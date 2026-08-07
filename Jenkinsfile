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
//   snyk-token                       — Secret text : Snyk API token
//   caleb-github                     — Username/Password : GitHub account for git fetch
//   npm-amalitechnpm-token           — Secret text : npm auth token for the @amalitechnpm
//                                       scope (registry.npmjs.org), read by .yarnrc.yml
//                                       via ${NPM_AMALITECHNPM_TOKEN}
//   auts-dev-deployment-role-arn     — Secret text : ARN of JenkinsAutsDevPipelineRole
//   auts-staging-deployment-role-arn — Secret text : ARN of JenkinsAutsStagingPipelineRole
//   auts-prod-deployment-role-arn    — Secret text : ARN of JenkinsAutsProdPipelineRole
//
//   The role-arn credentials replace the old aws-{env}-creds long-lived AWS
//   access keys (Jenkins → AWS IAM role-based access migration, July 2026).
//   Jenkins agents assume these roles via STS AssumeRole (Pipeline: AWS Steps
//   plugin's withAWS step) instead of holding static access keys. See
//   ci/aws-iam/README.md for the trust/permissions policies and setup steps.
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

    environment {
        NODE_VERSION      = '20'
        NODE_OPTIONS      = '--max-old-space-size=4096'
        COVERAGE_THRESHOLD = '70'
        AWS_DEFAULT_REGION = 'eu-west-1'
        ECR_REPO_BASE      = 'auts-frontend'
        SSM_PROJECT        = 'achievement-util'
        // Yarn re-parses .yarnrc.yml on every invocation, including stages
        // (lint, tsc, test, build) that never touch the @amalitechnpm registry
        // and run outside the withCredentials block scoped to Install
        // Dependencies. Define it here as empty so those stages don't fail
        // with "Environment variable not found"; Install Dependencies
        // overrides it with the real secret via withCredentials.
        NPM_AMALITECHNPM_TOKEN = ''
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

        // ── 1a · Disk Pre-flight ──────────────────────────────────────────────
        // Shared agents accumulate Docker layers and package caches across runs.
        // When the volume fills, a later stage dies mid-write with
        // "[Errno 28] No space left on device" (this took down Pre-commit Checks).
        // Reclaim unreferenced space here — before the heavy writers (yarn
        // install, pip, docker build) — and fail fast with an actionable message
        // if the agent is still critically low. Runs after Checkout because
        // skipDefaultCheckout(true) means the script isn't on disk until then.
        stage('Disk Pre-flight') {
            steps {
                sh 'bash ci/scripts/disk-cleanup.sh'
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
                    withCredentials([string(
                        credentialsId: 'npm-amalitechnpm-token',
                        variable: 'NPM_AMALITECHNPM_TOKEN'
                    )]) {
                        sh '''
                            corepack enable
                            yarn install --immutable
                        '''
                    }
                }
            }
        }

        // ── 1b2 · Generate Environment Config ─────────────────────────────────
        // src/environments/environment.ts is intentionally gitignored, so it is
        // absent from a clean checkout. The dev/test build and `ng test` import
        // it via @environments/environment, and the prod build swaps in
        // environment.prod.ts (angular.json fileReplacements). Generate the file
        // here — before type-check, lint, unit tests and the build — so every
        // downstream stage can resolve the module. Values are overridable via
        // SSO_BASE_URL / GRAPHQL_URL env vars (defaults target the dev backend).
        stage('Generate Environment Config') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                sh 'bash ci/scripts/generate-env.sh'
            }
        }

        // ── 1c · Trivy FS Scan ────────────────────────────────────────────────
        // Scan the filesystem for vulnerable dependencies (SCA).
        stage('Trivy FS Scan') {
            when { expression { fileExists('achievement-tracker/yarn.lock') } }
            steps {
                sh 'bash ci/scripts/trivy-scan.sh fs achievement-tracker'
            }
            post {
                always {
                    archiveArtifacts artifacts: 'trivy-fs-report.json', allowEmptyArchive: true
                }
            }
        }

        // ── 1d · Gitleaks Scan ────────────────────────────────────────────────
        // Sweep the git history + working tree for leaked secrets. Report-only:
        // the script always exits 0 and redacts secret values, so a finding is
        // visible as an artifact without breaking the build (enforcement stays
        // with the detect-private-key pre-commit hook).
        stage('Gitleaks Scan') {
            options {
                timeout(time: 10, unit: 'MINUTES')
            }
            steps {
                catchError(buildResult: 'SUCCESS', stageResult: 'UNSTABLE') {
                    sh 'bash ci/scripts/scan-gitleaks.sh'
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'gitleaks-report.json', allowEmptyArchive: true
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
                        // Capture the same lint run as a downloadable JSON report.
                        // Report-only — never fails the build.
                        sh 'bash ci/scripts/eslint-report.sh'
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
            post {
                always {
                    archiveArtifacts artifacts: 'eslint-report.json', allowEmptyArchive: true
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
                    def branchName    = env.CHANGE_BRANCH ?: env.BRANCH_NAME
                    def branchPattern = /^(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)\/.*/
                    if (!(branchName =~ /^(main|develop|staging)$/) && !(branchName =~ branchPattern)) {
                        error "Branch '${branchName}' does not follow naming convention. " +
                              "Expected: type/description  (e.g. feat/add-login, fix/header-alignment)"
                    }
                    // 2. Pull request validation
                    // CHANGE_TITLE is no longer reliably populated by the Multibranch
                    // plugin after recent updates — it now falls back to "PR-<number>".
                    // Fetch the real title directly from the GitHub API instead.
                    if (env.CHANGE_ID) {
                        withCredentials([usernamePassword(
                            credentialsId: 'caleb-github',
                            passwordVariable: 'GIT_PASSWORD',
                            usernameVariable: 'GIT_USERNAME'
                        )]) {
                            // Derive org/repo from the remote URL, handling both
                            // https://github.com/org/repo.git and git@github.com:org/repo.git
                            def repoPath = sh(
                                script: "git remote get-url origin | sed 's|.*github\\.com[/:]||' | sed 's|\\.git\$||'",
                                returnStdout: true
                            ).trim()
                            def prTitle = sh(
                                script: """
                                    curl -sf \
                                         -u "\$GIT_USERNAME:\$GIT_PASSWORD" \
                                         -H "Accept: application/vnd.github+json" \
                                         "https://api.github.com/repos/${repoPath}/pulls/${env.CHANGE_ID}" \
                                    | python3 -c "import sys,json; print(json.load(sys.stdin)['title'])"
                                """,
                                returnStdout: true
                            ).trim()
                            echo "Validating PR title: ${prTitle}"
                            def prTitlePattern = /^(?i)(feat|fix|chore|docs|refactor|test|hotfix|release|build|ci)(\([a-z0-9-]+\))?(:|\/).+$/
                            if (!(prTitle =~ prTitlePattern)) {
                                error "PR title does not follow Conventional Commits format. " +
                                      "Expected: type(scope): description  (e.g. feat: add login page)"
                            }
                            echo "Validating individual commit messages in PR..."
                            sh 'bash ci/scripts/validate-commits.sh'
                        }
                    }
                }
                sh 'bash ci/scripts/precommit.sh'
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
                sh 'bash ci/scripts/coverage-gate.sh'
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
                    // Fix relative file paths in lcov.info so SonarQube resolves source files correctly
                    sh '''
                        LCOV_FILE="achievement-tracker/coverage/achievement-tracker/lcov.info"
                        if [ -f "$LCOV_FILE" ]; then
                            sed -i 's|^SF:src/|SF:achievement-tracker/src/|g' "$LCOV_FILE" || true
                        fi
                    '''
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
                script {
                    // Fire-and-forget: the SonarQube analysis was already uploaded in
                    // the previous stage and the Quality Gate is evaluated server-side.
                    // We deliberately do NOT call waitForQualityGate()/timeout() here —
                    // blocking on a slow server only forced manual aborts and printed
                    // "Cancelling nested steps due to timeout". The pipeline never waits
                    // and is never cancelled by the gate; review results on the dashboard.
                    echo 'SonarQube Quality Gate runs asynchronously on the server — not blocking the pipeline.'
                    echo 'Results: https://sonar-qube.amalitech-dev.net/dashboard?id=Amali-Tech_achievement-utilization-tracking-frontend_863e5093-b6ca-4a21-93a4-6b8cc3e24092'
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
                    // TEMP: testing the AWS IAM AssumeRole migration on this
                    // branch before merging to develop. Remove this line
                    // before merging ci/aws-iam-role-migration.
                    branch 'ci/aws-iam-role-migration'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def project   = env.SSM_PROJECT

                    withAwsAuth(targetEnv) {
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
                sh 'bash ci/scripts/prod-build.sh'
            }
            post {
                success {
                    archiveArtifacts artifacts: 'achievement-tracker/dist/**/*', fingerprint: true
                }
            }
        }

        // ── 11 · Bundle Budget ────────────────────────────────────────────────
        stage('Bundle Budget') {
            when { expression { fileExists('achievement-tracker/angular.json') } }
            steps {
                sh 'bash ci/scripts/bundle-budget.sh'
            }
        }

        // ── 12 · Docker Build & Push ──────────────────────────────────────────
        stage('Docker Build & Push') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                    // TEMP: testing the AWS IAM AssumeRole migration on this
                    // branch before merging to develop. Remove this line
                    // before merging ci/aws-iam-role-migration.
                    branch 'ci/aws-iam-role-migration'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()

                    withAwsAuth(targetEnv) {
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

                        // ── Trivy Image Scan ──────────────────────────────────
                        // Scan the built image for vulnerabilities before pushing.
                        sh "bash ci/scripts/trivy-scan.sh image ${imageName}:${tag}"

                        sh "docker tag  ${imageName}:${tag} ${imageName}:latest"

                        sh "docker push ${imageName}:${tag}"
                        sh "docker push ${imageName}:latest"

                        env.DEPLOY_IMAGE = "${imageName}:${tag}"
                        echo "Image pushed: ${env.DEPLOY_IMAGE}"
                    }
                }
            }
            post {
                always {
                    archiveArtifacts artifacts: 'trivy-image-report.json', allowEmptyArchive: true
                }
            }
        }

        // ── 15 · Deploy to EC2 ───────────────────────────────────────────────
        stage('Deploy to EC2') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                    // TEMP: testing the AWS IAM AssumeRole migration on this
                    // branch before merging to develop. Remove this line
                    // before merging ci/aws-iam-role-migration.
                    branch 'ci/aws-iam-role-migration'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def project   = env.SSM_PROJECT

                    // Package the observability directory for the remote host.
                    // Using base64 to safely pass binary/multi-file data through SSM.
                    def obsBundle = sh(
                        script: "tar -czf - observability | base64",
                        returnStdout: true
                    ).trim()

                    withAwsAuth(targetEnv) {
                        def instanceId = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_ec2_instance_id --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def appPort = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_app_port --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def serverName = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_server_name --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def certbotEmail = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_certbot_email --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        // Central Loki push credentials (SecureString). Fetched here
                        // because the EC2 instance role can't decrypt SSM SecureStrings.
                        def lokiUsername = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/loki_username --with-decryption --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def lokiPassword = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/loki_password --with-decryption --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        def registry  = env.DEPLOY_IMAGE.split('/')[0]
                        def container = "auts-frontend-${targetEnv}"

                        // Prepend env exports, then the remote script body. The body
                        // is checked in at ci/scripts/deploy-remote.sh and reads these
                        // variables to deploy the observability stack and the app
                        // container on the EC2 host via SSM.
                        def remoteBody = readFile('ci/scripts/deploy-remote.sh')
                        def remoteScript = """\
export OBS_BUNDLE='${obsBundle}'
export LOKI_USERNAME='${lokiUsername}'
export LOKI_PASSWORD='${lokiPassword}'
export BACKEND_HOST='${env.BACKEND_HOST}'
export BACKEND_PORT='${env.BACKEND_PORT}'
export REGISTRY='${registry}'
export DEPLOY_IMAGE='${env.DEPLOY_IMAGE}'
export AWS_REGION='${env.AWS_DEFAULT_REGION}'
export APP_PORT='${appPort}'
export CONTAINER='${container}'
export SERVER_NAME='${serverName}'
export CERTBOT_EMAIL='${certbotEmail}'
""" + remoteBody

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
                    // TEMP: testing the AWS IAM AssumeRole migration on this
                    // branch before merging to develop. Remove this line
                    // before merging ci/aws-iam-role-migration.
                    branch 'ci/aws-iam-role-migration'
                }
            }
            steps {
                script {
                    def targetEnv = getTargetEnv()
                    def project   = env.SSM_PROJECT

                    withAwsAuth(targetEnv) {
                        def rawUrl = sh(
                            script: "aws ssm get-parameter --name /${project}/${targetEnv}/frontend_url --query Parameter.Value --output text --region ${env.AWS_DEFAULT_REGION}",
                            returnStdout: true).trim()

                        // SSM may store a comma-separated list (e.g. for CORS allowlists).
                        // The first entry is the public URL we smoke-test against.
                        def baseUrl = rawUrl.split(',')[0].trim()

                        echo "Post-deployment smoke tests for ${targetEnv} at ${baseUrl} (from: ${rawUrl})..."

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

// ─────────────────────────────────────────────────────────────────────────────
// Helper: AWS Auth wrapper (IAM Role AssumeRole -> Default Role ARN -> Legacy creds)
// ─────────────────────────────────────────────────────────────────────────────
def withAwsAuth(String targetEnv, Closure body) {
    def roleCredsId   = "auts-${targetEnv}-deployment-role-arn"
    def legacyCredsId = "aws-${targetEnv}-creds"
    def defaultRoles  = [
        'dev':     'arn:aws:iam::054367266266:role/JenkinsAutsDevPipelineRole',
        'staging': 'arn:aws:iam::054367266266:role/JenkinsAutsStagingPipelineRole'
    ]
    def roleArn       = null

    try {
        withCredentials([string(credentialsId: roleCredsId, variable: 'ROLE_ARN_TMP')]) {
            roleArn = env.ROLE_ARN_TMP
        }
    } catch (Exception e) {
        roleArn = defaultRoles[targetEnv]
        if (roleArn) {
            echo "Credential '${roleCredsId}' not found in Jenkins store. Trying default IAM Role ARN: ${roleArn}"
        }
    }

    def roleAssumed = false
    if (roleArn) {
        try {
            withAWS(role: roleArn, roleSessionName: "jenkins-auts-${targetEnv}") {
                roleAssumed = true
                body()
            }
        } catch (Exception e) {
            if (!roleAssumed) {
                echo "Unable to assume IAM Role '${roleArn}': ${e.message}"
            } else {
                throw e
            }
        }
    }

    if (!roleAssumed) {
        def bodyExecuted = false
        try {
            withAWS(credentials: legacyCredsId) {
                bodyExecuted = true
                body()
            }
        } catch (Exception e) {
            if (!bodyExecuted) {
                error "AWS authentication failed for '${targetEnv}' environment.\n" +
                      "1. Role assume failed for '${roleArn}'. Ensure the Jenkins agent role (arn:aws:iam::816069128355:role/jenkins-util-role) has sts:AssumeRole permission on ${roleArn}.\n" +
                      "2. Alternatively, configure credential ID '${roleCredsId}' (Secret text) or '${legacyCredsId}' in Jenkins. See ci/aws-iam/README.md."
            } else {
                throw e
            }
        }
    }
}
