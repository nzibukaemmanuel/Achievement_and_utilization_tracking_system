// ─────────────────────────────────────────────────────────────────────────────
// Jenkins Declarative Pipeline
// App  : achievement-utilization-tracking-frontend (Angular · Vitest · nginx)
// Node : 20   |   Registry: AWS ECR   |   Deploy target: AWS EC2
//
// Required Jenkins plugins:
//   Pipeline, NodeJS, Docker Pipeline, AnsiColor, Timestamper,
//   HTML Publisher, JUnit, Email Extension,
//   SonarQube Scanner, Sonar Quality Gates,
//   Pipeline: AWS Steps
//
// Required Jenkins credentials:
//   snyk-token              — Secret text : Snyk API token
//   caleb-github            — Username/Password : GitHub account for git fetch
//   aws-dev-creds           — AWS credentials : dev  account
//   aws-staging-creds       — AWS credentials : staging account
//   aws-prod-creds          — AWS credentials : prod account
//
// Required Jenkins global tools  (Manage Jenkins → Global Tool Configuration):
//   NodeJS installation named "node20"
//   SonarQube Scanner installation named "SonarScanner"
//
// Required Jenkins system config  (Manage Jenkins → Configure System):
//   SonarQube server (default / unnamed) with URL + auth token
// ─────────────────────────────────────────────────────────────────────────────

pipeline {

    agent any

    options {
        timeout(time: 2, unit: 'HOURS')
        buildDiscarder(logRotator(numToKeepStr: '10'))
        disableConcurrentBuilds()
        timestamps()
        skipDefaultCheckout(true)
    }

    parameters {
        booleanParam(name: 'SKIP_DEPLOY', defaultValue: false, description: 'Skip deployment to EC2')
    }

    environment {
        NODE_VERSION      = '20'
        NODE_OPTIONS      = '--max-old-space-size=4096'
        COVERAGE_THRESHOLD = '70'
        AWS_DEFAULT_REGION = 'eu-west-1'
        ECR_REPO_BASE      = 'auts-frontend'
        SSM_PROJECT        = 'achievement-util'
    }

    tools {
        nodejs 'node20'
    }

    // ═════════════════════════════════════════════════════════════════════════
    // STAGES
    // ═════════════════════════════════════════════════════════════════════════
    stages {

        // ── 1 · Checkout ──────────────────────────────────────────────────────
        stage('Checkout') {
            steps {
                retry(3) {
                    timeout(time: 5, unit: 'MINUTES') {
                        checkout scm
                    }
                }
            }
        }

        // ── 1b · Install Dependencies ─────────────────────────────────────────
        // Yarn 4 (Berry) is pinned via package.json#packageManager. Corepack
        // (bundled with Node 20) reads that field and downloads the right
        // yarn version on first run. nodeLinker is node-modules, so npx/ng
        // resolve normally from node_modules/.bin after install.
        stage('Install Dependencies') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                dir('achievement-tracker') {
                    sh '''
                        corepack enable
                        yarn install --immutable
                    '''
                }
            }
        }

        // ── 2 · Code Quality ──────────────────────────────────────────────────
        // Prettier format, ESLint, and TypeScript strict check run in parallel.
        // Non-fatal so a formatter diff does not block security or test stages.
        // Angular project lives in achievement-tracker/ subfolder.
        stage('Code Quality') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            parallel {

                stage('Prettier') {
                    steps {
                        dir('achievement-tracker') {
                            // Use yarn (pinned via corepack) instead of npx — some
                            // Jenkins agents have a broken npm that errors with
                            // "Class extends value undefined is not a constructor".
                            sh '''
                                yarn prettier \
                                    --check "src/**/*.{ts,html,scss,css}" \
                                    --log-level warn \
                                || echo "WARNING: Prettier found formatting issues — run: yarn prettier --write ."
                            '''
                        }
                    }
                }

                stage('ESLint') {
                    steps {
                        dir('achievement-tracker') {
                            sh 'yarn lint || echo "WARNING: ESLint found issues."'
                        }
                    }
                }

                stage('TypeScript Strict Check') {
                    steps {
                        dir('achievement-tracker') {
                            sh 'yarn tsc --noEmit || echo "WARNING: TypeScript type errors found."'
                        }
                    }
                }

            }
        }


        // ── 4 · Pre-commit Checks ─────────────────────────────────────────────
        stage('Pre-commit Checks') {
            options {
                timeout(time: 10, unit: 'MINUTES')
            }
            steps {
                script {
                    // 1. Branch naming convention
                    def branchName   = env.CHANGE_BRANCH ?: env.BRANCH_NAME
                    def branchPattern = /^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)\/.*/

                    if (!(branchName =~ /^(main|develop|staging)$/) && !(branchName =~ branchPattern)) {
                        error "Branch '${branchName}' does not follow naming convention. " +
                              "Expected: type/description  (e.g. feat/add-login, fix/header-alignment)"
                    }

                    // 2. Pull request validation
                    if (env.CHANGE_ID) {
                        echo "Validating PR title: ${env.CHANGE_TITLE}"
                        def prTitlePattern = /^(?i)(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)(\([a-z0-9-]+\))?(:|\/).{1,150}$/
                        if (!(env.CHANGE_TITLE =~ prTitlePattern)) {
                            error "PR title does not follow Conventional Commits format. " +
                                  "Expected: type(scope): description  (e.g. feat: add login page)"
                        }

                        echo "Validating individual commit messages in PR..."
                        withCredentials([usernamePassword(
                            credentialsId: 'caleb-github',
                            passwordVariable: 'GIT_PASSWORD',
                            usernameVariable: 'GIT_USERNAME'
                        )]) {
                            sh '''
                                git fetch "https://${GIT_USERNAME}:${GIT_PASSWORD}@github.com/Amali-Tech/achievement-utilization-tracking-frontend.git" \
                                    ${CHANGE_TARGET}:${CHANGE_TARGET} --no-tags

                                COMMITS=$(git log --no-merges --pretty=format:"%s" ${CHANGE_TARGET}..HEAD)
                                PATTERN='^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)(\\([a-z0-9-]+\\))?(:|/).{1,150}$'

                                echo "$COMMITS" | while read -r line; do
                                    if [ -n "$line" ] && ! echo "$line" | grep -qiE "$PATTERN"; then
                                        echo "ERROR: Invalid commit message: \"$line\""
                                        echo "All commits must follow Conventional Commits format (e.g. feat: add login page)."
                                        exit 1
                                    fi
                                done
                            '''
                        }
                    }
                }

                // Pre-commit hooks (Prettier, ESLint fixers, end-of-file, etc.)
                // Prefer an isolated venv. Fall back to a --user install when
                // python3-venv is missing on the agent (PEP 668 systems need
                // --break-system-packages for user installs into the system Python).
                sh '''
                    if python3 -m venv venv 2>/dev/null; then
                        . venv/bin/activate
                        pip install --upgrade pip --quiet
                        pip install pre-commit --quiet
                        PRECOMMIT=pre-commit
                    else
                        echo "python3-venv unavailable; using --user install"
                        python3 -m pip install --user --break-system-packages --quiet pre-commit
                        PRECOMMIT="$(python3 -m site --user-base)/bin/pre-commit"
                    fi
                    "$PRECOMMIT" run --all-files --hook-stage pre-commit
                '''
            }
        }

        // ── 5 · Unit Tests & Coverage ─────────────────────────────────────────
        stage('Unit Tests') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                dir('achievement-tracker') {
                    sh '''
                        mkdir -p test-results

                        # Angular 21 wraps Vitest via @angular/build:unit-test.
                        # Builder coverage/reporter options live in angular.json
                        # so JUnit + lcov land on disk.
                        # Use yarn over npx — broken npm on some agents errors
                        # with "Class extends value undefined is not a constructor".
                        yarn ng test --watch=false --coverage
                    '''
                }
            }
            post {
                always {
                    junit testResults: 'achievement-tracker/test-results/junit.xml', allowEmptyResults: true
                    script {
                        try {
                            publishHTML(target: [
                                allowMissing          : true,
                                alwaysLinkToLastBuild : true,
                                keepAll               : true,
                                reportDir             : 'achievement-tracker/coverage',
                                reportFiles           : 'index.html',
                                reportName            : 'Coverage Report'
                            ])
                        } catch (NoSuchMethodError e) {
                            echo "HTML Publisher plugin not installed; skipping coverage report publish."
                        }
                    }
                    archiveArtifacts artifacts: 'achievement-tracker/coverage/**', allowEmptyArchive: true
                }
            }
        }

        // ── 6 · Coverage Gate ─────────────────────────────────────────────────
        stage('Coverage Gate') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                dir('achievement-tracker') {
                    sh '''
                        LCOV=$(find coverage -name "lcov.info" 2>/dev/null | head -1)
                        if [ -z "$LCOV" ]; then
                            echo "ERROR: No lcov.info found — coverage was not generated."
                            exit 1
                        fi

                        TOTAL=$(grep -E "^LF:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')
                        HIT=$(grep   -E "^LH:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')

                        if [ "$TOTAL" -eq 0 ]; then
                            echo "ERROR: Zero coverable lines found."
                            exit 1
                        fi

                        PCT=$(echo "scale=2; $HIT * 100 / $TOTAL" | bc)
                        echo "Line coverage: ${PCT}%  (minimum: ${COVERAGE_THRESHOLD}%)"

                        if [ "$(echo "$PCT < ${COVERAGE_THRESHOLD}" | bc -l)" -eq 1 ]; then
                            echo "FAIL: ${PCT}% is below the required ${COVERAGE_THRESHOLD}%."
                            exit 1
                        fi
                        echo "PASS: Coverage meets threshold."
                    '''
                }
            }
        }

        // ── 7 · SonarQube Analysis ────────────────────────────────────────────
        // Runs on protected branches and all pull requests.
        // Coverage report from stage 5 is on disk and imported automatically.
        // sonar-project.properties (at repo root) points sonar.sources at
        // achievement-tracker/src and the lcov path at achievement-tracker/coverage,
        // so the scanner is invoked from the workspace root.
        stage('SonarQube Analysis') {
            when {
                allOf {
                    expression { fileExists('achievement-tracker/angular.json') }
                    anyOf {
                        branch 'develop'
                        branch 'staging'
                        branch 'main'
                        changeRequest()
                    }
                }
            }
            steps {
                script {
                    def scannerHome = tool 'SonarScanner'
                    withSonarQubeEnv() {
                        sh "${scannerHome}/bin/sonar-scanner " +
                           "-Dsonar.projectKey=Amali-Tech_achievement-utilization-tracking-frontend_863e5093-b6ca-4a21-93a4-6b8cc3e24092 " +
                           "-Dsonar.projectName=achievement-utilization-tracking-frontend"
                    }
                }
            }
        }

        // ── 8 · Quality Gate ──────────────────────────────────────────────────
        stage('Quality Gate') {
            when {
                allOf {
                    expression { fileExists('achievement-tracker/angular.json') }
                    anyOf {
                        branch 'main'
                        branch 'develop'
                        branch 'staging'
                        changeRequest()
                    }
                }
            }
            steps {
                timeout(time: 1, unit: 'HOURS') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        // ── 9 · Fetch Backend Endpoint ────────────────────────────────────────
        // Reads the backend's private IP and port from SSM Parameter Store
        // (published by the backend pipeline). The backend lives in a private
        // subnet, so the browser can't reach it directly — instead, nginx on
        // the frontend EC2 reverse-proxies /api/* to BACKEND_HOST:BACKEND_PORT.
        // These values are injected into the running container at deploy time.
        stage('Fetch Backend Endpoint') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def credsId   = "aws-${targetEnv}-creds"
                    def project   = env.SSM_PROJECT

                    withCredentials([[$class: 'AmazonWebServicesCredentialsBinding',
                                      credentialsId      : credsId,
                                      accessKeyVariable  : 'AWS_ACCESS_KEY_ID',
                                      secretKeyVariable  : 'AWS_SECRET_ACCESS_KEY']]) {

                        echo "Fetching backend connection details from SSM (/${project}/${targetEnv}/)..."

                        env.BACKEND_HOST = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/backend_private_ip --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true
                        ).trim()

                        env.BACKEND_PORT = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/backend_app_port --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true
                        ).trim()

                        echo "nginx will proxy /api/* to ${env.BACKEND_HOST}:${env.BACKEND_PORT}"
                    }
                }
            }
        }

        // ── 10 · Production Build ─────────────────────────────────────────────
        stage('Production Build') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                dir('achievement-tracker') {
                    sh '''
                        # Browser hits /api on the same origin; nginx proxies to the
                        # private-subnet backend. No backend IP is baked into the bundle.
                        export VITE_API_URL=/api
                        # Use yarn over npx — broken npm on some agents errors
                        # with "Class extends value undefined is not a constructor".
                        yarn ng build --configuration production

                        echo "Build completed using API: $VITE_API_URL"

                        echo ""
                        echo "=== Artefact sizes ==="
                        du -sh dist/
                        find dist/ -name "*.js"  ! -name "*.map" -exec du -sh {} \\; | sort -rh | head -15
                        find dist/ -name "*.css"                 -exec du -sh {} \\; | sort -rh | head -5
                    '''
                }
            }
            post {
                success {
                    archiveArtifacts artifacts: 'achievement-tracker/dist/**/*', fingerprint: true
                }
            }
        }

        // ── 11 · Bundle Budget ────────────────────────────────────────────────
        // Mirrors the Angular CLI budget: 500 kB warning, 1 MB hard limit.
        stage('Bundle Budget') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                dir('achievement-tracker') {
                    sh '''
                        WARN=512000
                        HARD=1048576
                        FAIL=0

                        for JS in $(find dist/ -name "main*.js" ! -name "*.map" 2>/dev/null); do
                            SIZE=$(stat -f%z "$JS" 2>/dev/null || stat -c%s "$JS")
                            echo "$(basename $JS)  →  ${SIZE} bytes"
                            if   [ "$SIZE" -gt "$HARD" ]; then
                                echo "  ERROR: exceeds 1 MB hard limit"
                                FAIL=1
                            elif [ "$SIZE" -gt "$WARN" ]; then
                                echo "  WARN:  exceeds 500 kB — consider lazy-loading"
                            else
                                echo "  OK"
                            fi
                        done

                        exit $FAIL
                    '''
                }
            }
        }

        // ── 12 · Docker Build & Push ──────────────────────────────────────────
        stage('Docker Build & Push') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def credsId   = "aws-${targetEnv}-creds"

                    withCredentials([[$class: 'AmazonWebServicesCredentialsBinding',
                                      credentialsId      : credsId,
                                      accessKeyVariable  : 'AWS_ACCESS_KEY_ID',
                                      secretKeyVariable  : 'AWS_SECRET_ACCESS_KEY']]) {

                        def registry  = sh(script: "aws sts get-caller-identity --query Account --output text",
                                           returnStdout: true).trim() +
                                        ".dkr.ecr.${env.AWS_DEFAULT_REGION}.amazonaws.com"
                        def imageName = "${registry}/${env.ECR_REPO_BASE}-${targetEnv}"
                        // env.GIT_COMMIT is not always populated when
                        // skipDefaultCheckout(true) is combined with `checkout scm`,
                        // so read the SHA directly from the workspace's git index.
                        def tag       = sh(script: 'git rev-parse --short=7 HEAD',
                                           returnStdout: true).trim()

                        sh "aws ecr get-login-password --region ${env.AWS_DEFAULT_REGION} | docker login --username AWS --password-stdin ${registry}"

                        sh "docker build -t ${imageName}:${tag} ."
                        sh "docker tag  ${imageName}:${tag} ${imageName}:latest"

                        sh "docker push ${imageName}:${tag}"
                        sh "docker push ${imageName}:latest"

                        env.DEPLOY_IMAGE = "${imageName}:${tag}"
                        echo "Image pushed: ${env.DEPLOY_IMAGE}"
                    }
                }
            }
        }

        // ── 14 · Approval for Deployment ─────────────────────────────────────
        // develop auto-approves so the dev environment stays continuous;
        // staging and main still require a human gate.
        stage('Approval for Deployment') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                }
            }
            steps {
                script {
                    if (env.BRANCH_NAME == 'develop') {
                        echo "Auto-approving deployment to develop."
                    } else {
                        input message: "Approve deployment to ${env.BRANCH_NAME}?", ok: "Deploy"
                    }
                }
            }
        }

        // ── 15 · Deploy to EC2 ───────────────────────────────────────────────
        stage('Deploy to EC2') {
            when {
                allOf {
                    anyOf {
                        branch 'develop'
                        branch 'staging'
                        branch 'main'
                    }
                    expression { params.SKIP_DEPLOY == false }
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def credsId   = "aws-${targetEnv}-creds"
                    def project   = env.SSM_PROJECT

                    // Package the observability directory for the remote host.
                    // Using base64 to safely pass binary/multi-file data through SSM.
                    def obsBundle = sh(
                        script: "tar -czf - observability | base64",
                        returnStdout: true
                    ).trim()

                    withCredentials([[$class: 'AmazonWebServicesCredentialsBinding',
                                      credentialsId    : credsId,
                                      accessKeyVariable: 'AWS_ACCESS_KEY_ID',
                                      secretKeyVariable: 'AWS_SECRET_ACCESS_KEY']]) {

                        def instanceId = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_ec2_instance_id --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def appPort = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_app_port --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def registry  = env.DEPLOY_IMAGE.split('/')[0]
                        def container = "auts-frontend-${targetEnv}"

                        // Script executed on the EC2 host by SSM agent.
                        // 1. Authenticate with ECR
                        // 2. Deploy/Refresh the observability stack
                        // 3. Deploy/Refresh the frontend application container
                        def remoteScript = """
                            set -euo pipefail
                            WORKDIR="/home/ec2-user/auts"
                            mkdir -p "\$WORKDIR"
                            cd "\$WORKDIR"

                            echo "Updating observability configurations..."
                            echo "${obsBundle}" | base64 -d | tar -xzf -

                            # Inject real backend IP into Prometheus config
                            sed -i "s/BACKEND_IP/${env.BACKEND_HOST}/g" observability/prometheus/prometheus.yml

                            docker compose -f observability/docker-compose.yml up -d --remove-orphans

                            echo "Deploying application container..."
                            aws ecr get-login-password --region ${env.AWS_DEFAULT_REGION} \\
                              | docker login --username AWS --password-stdin ${registry}

                            docker pull ${env.DEPLOY_IMAGE}
                            docker rm -f ${container} 2>/dev/null || true
                            docker run -d --name ${container} --restart unless-stopped \\
                              -e BACKEND_HOST=${env.BACKEND_HOST} \\
                              -e BACKEND_PORT=${env.BACKEND_PORT} \\
                              -p ${appPort}:8080 ${env.DEPLOY_IMAGE}

                            docker image prune -f
                        """.stripIndent().trim()

                        // Pass the script as a JSON file to avoid shell-quoting hell
                        writeFile file: 'ssm-params.json',
                                  text: groovy.json.JsonOutput.toJson([commands: [remoteScript]])

                        def cmdId = sh(
                            script: """
                                aws ssm send-command \\
                                  --region ${env.AWS_DEFAULT_REGION} \\
                                  --instance-ids ${instanceId} \\
                                  --document-name AWS-RunShellScript \\
                                  --comment "Deploy ${env.DEPLOY_IMAGE} + Obs Stack" \\
                                  --parameters file://ssm-params.json \\
                                  --query Command.CommandId --output text
                            """, returnStdout: true).trim()

                        echo "SSM command dispatched: ${cmdId} → ${instanceId}"

                        sh "aws ssm wait command-executed --region ${env.AWS_DEFAULT_REGION} --command-id ${cmdId} --instance-id ${instanceId}"

                        sh """
                            echo '─── stdout ───'
                            aws ssm get-command-invocation \\
                              --region ${env.AWS_DEFAULT_REGION} \\
                              --command-id ${cmdId} \\
                              --instance-id ${instanceId} \\
                              --query StandardOutputContent --output text
                            echo '─── stderr ───'
                            aws ssm get-command-invocation \\
                              --region ${env.AWS_DEFAULT_REGION} \\
                              --command-id ${cmdId} \\
                              --instance-id ${instanceId} \\
                              --query StandardErrorContent --output text
                        """
                    }
                }
            }
        }

        // ── 16 · Post-Deployment Verification ────────────────────────────────
        // Reads the public-facing URL from SSM (published by the IaC repo —
        // typically an ALB DNS name or EC2 EIP) and runs a smoke test.
        //
        // Required SSM parameter (per env):
        //   /<project>/<env>/frontend_url
        stage('Post-Deployment Verification') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def credsId   = "aws-${targetEnv}-creds"
                    def project   = env.SSM_PROJECT

                    withCredentials([[$class: 'AmazonWebServicesCredentialsBinding',
                                      credentialsId    : credsId,
                                      accessKeyVariable: 'AWS_ACCESS_KEY_ID',
                                      secretKeyVariable: 'AWS_SECRET_ACCESS_KEY']]) {

                        def baseUrl = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_url --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        echo "Post-deployment smoke tests for ${targetEnv} at ${baseUrl}..."

                        retry(10) {
                            timeout(time: 5, unit: 'MINUTES') {
                                sleep(30)
                                echo "Checking: ${baseUrl}/health"
                                sh """
                                    STATUS=\$(curl -s -o /dev/null -w "%{http_code}" ${baseUrl}/health || echo "000")
                                    if [ "\$STATUS" -eq 200 ]; then
                                        echo "Health check PASSED."
                                    else
                                        echo "Health check FAILED with status \$STATUS — service may still be starting."
                                        exit 1
                                    fi
                                """
                            }
                        }
                    }
                }
            }
        }

    } // end stages

    // ═════════════════════════════════════════════════════════════════════════
    // POST ACTIONS
    // ═════════════════════════════════════════════════════════════════════════
    post {
        always {
            script {
                try {
                    cleanWs()
                } catch (Exception e) {
                    echo "Warning: Workspace cleanup skipped (agent may have gone offline): ${e.message}"
                }
            }
        }
        success {
            echo "Pipeline completed successfully!"
        }
        failure {
            echo "Pipeline failed. Please check the logs."
        }
    }

}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: map branch name → deployment environment
// ─────────────────────────────────────────────────────────────────────────────
def getTargetEnv() {
    if (env.BRANCH_NAME == 'main')    return 'prod'
    if (env.BRANCH_NAME == 'staging') return 'staging'
    return 'dev'
}
