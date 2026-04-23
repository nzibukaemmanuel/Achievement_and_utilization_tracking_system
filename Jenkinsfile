// ─────────────────────────────────────────────────────────────────────────────
// Jenkins Declarative Pipeline
// App  : achievement-utilization-tracking-frontend (Angular · Vitest · nginx)
// Node : 20   |   Registry: AWS ECR   |   Deploy target: AWS ECS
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
//   NodeJS installation named "NodeJS-20"
//   Maven  installation named "maven"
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
        booleanParam(name: 'SKIP_DEPLOY', defaultValue: false, description: 'Skip deployment to ECS')
    }

    environment {
        NODE_VERSION      = '20'
        NODE_OPTIONS      = '--max-old-space-size=4096'
        COVERAGE_THRESHOLD = '70'
        AWS_DEFAULT_REGION = 'us-west-2'
        ECR_REPO_BASE      = 'auts-frontend'
        ECS_CLUSTER_BASE   = 'auts-cluster'
        ECS_SERVICE_BASE   = 'auts-frontend-service'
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

        // ── 2 · Code Quality ──────────────────────────────────────────────────
        // Prettier format, ESLint, and TypeScript strict check run in parallel.
        // Non-fatal so a formatter diff does not block security or test stages.
        stage('Code Quality') {
            parallel {

                stage('Prettier') {
                    steps {
                        sh '''
                            npx prettier \
                                --check "src/**/*.{ts,html,scss,css}" \
                                --log-level warn \
                            || echo "WARNING: Prettier found formatting issues — run: npx prettier --write ."
                        '''
                    }
                }

                stage('ESLint') {
                    steps {
                        sh 'npm run lint || echo "WARNING: ESLint found issues."'
                    }
                }

                stage('TypeScript Strict Check') {
                    steps {
                        sh 'npx tsc --noEmit || echo "WARNING: TypeScript type errors found."'
                    }
                }

            }
        }

        // ── 3 · Security Scans ──────────────────────────────────────────────
        stage('Security Scans') {
            options {
                timeout(time: 25, unit: 'MINUTES')
            }
            steps {
                script {
                    // 1. Secret Scan (Gitleaks)
                    echo "Running Secret Scan..."
                    sh '''
                        if ! command -v gitleaks &> /dev/null; then
                            echo "Gitleaks not found, installing..."
                            curl -Lo /tmp/gitleaks.tar.gz https://github.com/gitleaks/gitleaks/releases/download/v8.18.2/gitleaks_8.18.2_linux_x64.tar.gz
                            tar -xzf /tmp/gitleaks.tar.gz -C /tmp gitleaks
                        fi
                        /tmp/gitleaks detect --source=. --verbose --redact || echo "WARNING: Gitleaks found potential secrets. Check the logs."
                        # For now, we warn to avoid breaking builds on old history, 
                        # but in a fully hardened pipeline, we should fail.
                    '''

                    // 2. NPM Audit
                    echo "Running npm audit..."
                    sh 'npm audit --audit-level=high'

                    // 2. Snyk
                    withCredentials([string(credentialsId: 'snyk-token', variable: 'SNYK_TOKEN')]) {
                        // Download Snyk binary once per agent; reuse on subsequent builds
                        sh '''
                            if [ ! -x /tmp/snyk ]; then
                                echo "Downloading Snyk binary..."
                                curl -Lo /tmp/snyk https://static.snyk.io/cli/latest/snyk-linux && chmod +x /tmp/snyk
                            else
                                echo "Snyk binary already present, skipping download."
                            fi
                        '''

                        // Open-source dependency vulnerabilities
                        echo "Running Snyk dependency scan..."
                        sh '/tmp/snyk test --token=$SNYK_TOKEN --severity-threshold=high'

                        sleep 5

                        // SAST — scans TypeScript source for XSS vectors, injection flaws,
                        // insecure patterns, and hardcoded secrets
                        echo "Running Snyk Code (SAST) scan..."
                        sh '/tmp/snyk code test --token=$SNYK_TOKEN --severity-threshold=high'

                        // Monitor protected branches in the Snyk dashboard
                        if (env.BRANCH_NAME in ['main', 'develop', 'staging']) {
                            echo "Monitoring project in Snyk dashboard..."
                            sh '/tmp/snyk monitor --token=$SNYK_TOKEN --org=amali-tech'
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
                sh '''
                    python3 -m venv venv
                    . venv/bin/activate
                    pip install --upgrade pip --quiet
                    pip install pre-commit --quiet
                    pre-commit run --all-files --hook-stage pre-commit
                '''
            }
        }

        // ── 5 · Unit Tests & Coverage ─────────────────────────────────────────
        stage('Unit Tests') {
            steps {
                sh '''
                    mkdir -p test-results

                    # Angular 21 wraps Vitest via @angular/build:unit-test.
                    # --run       → single-pass, no watch mode
                    # --coverage  → generates coverage/lcov.info (consumed by SonarQube)
                    npm test -- \
                        --run \
                        --coverage \
                        --reporter=verbose \
                        --reporter=junit \
                        --outputFile.junit=test-results/junit.xml
                '''
            }
            post {
                always {
                    junit testResults: 'test-results/junit.xml', allowEmptyResults: true
                    publishHTML(target: [
                        allowMissing          : true,
                        alwaysLinkToLastBuild : true,
                        keepAll               : true,
                        reportDir             : 'coverage',
                        reportFiles           : 'index.html',
                        reportName            : 'Coverage Report'
                    ])
                    archiveArtifacts artifacts: 'coverage/**', allowEmptyArchive: true
                }
            }
        }

        // ── 6 · Coverage Gate ─────────────────────────────────────────────────
        stage('Coverage Gate') {
            steps {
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

        // ── 7 · SonarQube Analysis ────────────────────────────────────────────
        // Runs on protected branches and all pull requests.
        // Coverage report from stage 5 is on disk and imported automatically.
        stage('SonarQube Analysis') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                    branch 'staging'
                    changeRequest()
                }
            }
            steps {
                script {
                    def mvn = tool 'maven'
                    withSonarQubeEnv() {
                        sh "${mvn}/bin/mvn clean verify sonar:sonar " +
                           "-Dsonar.projectKey=Amali-Tech_achievement-utilization-tracking-frontend_863e5093-b6ca-4a21-93a4-6b8cc3e24092 " +
                           "-Dsonar.projectName='achievement-utilization-tracking-frontend'"
                    }
                }
            }
        }

        // ── 8 · Quality Gate ──────────────────────────────────────────────────
        stage('Quality Gate') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                    branch 'staging'
                    changeRequest()
                }
            }
            steps {
                timeout(time: 1, unit: 'HOURS') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        // ── 9 · Production Build ──────────────────────────────────────────────
        stage('Production Build') {
            steps {
                sh '''
                    npx ng build --configuration production

                    echo ""
                    echo "=== Artefact sizes ==="
                    du -sh dist/
                    find dist/ -name "*.js"  ! -name "*.map" -exec du -sh {} \\; | sort -rh | head -15
                    find dist/ -name "*.css"                 -exec du -sh {} \\; | sort -rh | head -5
                '''
            }
            post {
                success {
                    archiveArtifacts artifacts: 'dist/**/*', fingerprint: true
                }
            }
        }

        // ── 10 · Bundle Budget ────────────────────────────────────────────────
        // Mirrors the Angular CLI budget: 500 kB warning, 1 MB hard limit.
        stage('Bundle Budget') {
            steps {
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

        // ── 11 · Docker Build & Push ──────────────────────────────────────────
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
                        def tag       = env.GIT_COMMIT.take(7)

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

        // ── 12 · Snyk Container Scan ──────────────────────────────────────────
        // Scans the pushed nginx image for OS-level CVEs.
        stage('Snyk Container Scan') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'staging'
                    branch 'main'
                }
            }
            steps {
                withCredentials([string(credentialsId: 'snyk-token', variable: 'SNYK_TOKEN')]) {
                    sh '/tmp/snyk container test --token=$SNYK_TOKEN --severity-threshold=high $DEPLOY_IMAGE'
                }
            }
        }

        // ── 13 · Approval for Deployment ─────────────────────────────────────
        stage('Approval for Deployment') {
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
                input message: "Approve deployment to ${env.BRANCH_NAME}?", ok: "Deploy"
            }
        }

        // ── 14 · Deploy to ECS ────────────────────────────────────────────────
        stage('Deploy to ECS') {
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

                    withCredentials([[$class: 'AmazonWebServicesCredentialsBinding',
                                      credentialsId      : credsId,
                                      accessKeyVariable  : 'AWS_ACCESS_KEY_ID',
                                      secretKeyVariable  : 'AWS_SECRET_ACCESS_KEY']]) {

                        sh """
                            aws ecs update-service \
                                --cluster ${env.ECS_CLUSTER_BASE}-${targetEnv} \
                                --service ${env.ECS_SERVICE_BASE}-${targetEnv} \
                                --force-new-deployment \
                                --region ${env.AWS_DEFAULT_REGION}
                        """

                        echo "Deployment triggered for ${targetEnv} environment."
                    }
                }
            }
        }

        // ── 15 · Post-Deployment Verification ────────────────────────────────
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
                    def baseUrls  = [
                        'dev'    : "http://${env.ECS_SERVICE_BASE}-dev.local",      // update with actual ALB/DNS URLs
                        'staging': "http://${env.ECS_SERVICE_BASE}-staging.local",
                        'prod'   : "http://${env.ECS_SERVICE_BASE}.local"
                    ]
                    def baseUrl = baseUrls[targetEnv]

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
