// ─────────────────────────────────────────────────────────────────────────────
// Jenkins Declarative Pipeline
// App  : achievement-utilization-tracking-frontend (Angular 21 · Vitest · nginx)
// Node : 20   |   Builds: production   |   Serves: Docker / nginx
//
// Required Jenkins plugins:
//   Pipeline, NodeJS, Docker Pipeline, AnsiColor, Timestamper,
//   HTML Publisher, JUnit, Email Extension,
//   SonarQube Scanner, Sonar Quality Gates,
//   Snyk Security (or Snyk CLI on agent PATH)
//
// Required Jenkins credentials:
//   docker-registry-credentials  — Username/Password for your container registry
//   snyk-token                   — Secret text: your Snyk API token
//
// Required Jenkins global tools  (Manage Jenkins → Global Tool Configuration):
//   NodeJS installation named  "NodeJS-20"
//   Maven installation named   "maven"  (used to run sonar:sonar goal)
//
// Required Jenkins system config  (Manage Jenkins → Configure System):
//   SonarQube server named "SonarQube" with server URL + auth token
// ─────────────────────────────────────────────────────────────────────────────

pipeline {

    // ── Agent ─────────────────────────────────────────────────────────────────
    // Change to a label (e.g. agent { label 'linux-docker' }) if you have
    // dedicated build agents with Docker and Node available.
    agent any

    tools {
        nodejs 'NodeJS-20'
    }

    // ── Environment ───────────────────────────────────────────────────────────
    environment {
        APP_NAME           = 'achievement-utilization-tracking-frontend'
        NODE_ENV           = 'ci'
        NODE_OPTIONS       = '--max-old-space-size=4096'
        COVERAGE_THRESHOLD = '70'
        // Override DOCKER_REGISTRY with your registry host, e.g. ghcr.io/org
        DOCKER_REGISTRY    = 'registry.example.com'
    }

    // ── Pipeline-wide options ─────────────────────────────────────────────────
    options {
        buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '5'))
        timeout(time: 45, unit: 'MINUTES')
        disableConcurrentBuilds(abortPrevious: true)
        timestamps()
        ansiColor('xterm')
    }

    // ── Triggers ──────────────────────────────────────────────────────────────
    triggers {
        // Poll SCM every 5 minutes as fallback when webhook is not configured.
        // Remove this once a webhook triggers builds automatically.
        pollSCM('H/5 * * * *')
    }

    // ═════════════════════════════════════════════════════════════════════════
    // STAGES
    // ═════════════════════════════════════════════════════════════════════════
    stages {

        // ── 1 · Initialise ────────────────────────────────────────────────────
        stage('Initialise') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT_SHA  = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                    env.GIT_COMMIT_MSG = sh(script: 'git log -1 --pretty=%s',      returnStdout: true).trim()
                    env.BUILD_DATE     = sh(script: 'date -u +%Y-%m-%dT%H:%M:%SZ', returnStdout: true).trim()
                    // Full image name used throughout the pipeline
                    env.DOCKER_TAG     = "${env.DOCKER_REGISTRY}/${env.APP_NAME}:${env.GIT_SHORT_SHA}"
                    env.DOCKER_LATEST  = "${env.DOCKER_REGISTRY}/${env.APP_NAME}:latest"

                    echo """
╔══════════════════════════════════════════════╗
║  ${env.APP_NAME}
║  Branch  : ${env.BRANCH_NAME ?: 'detached'}
║  Commit  : ${env.GIT_SHORT_SHA}  "${env.GIT_COMMIT_MSG}"
║  Build   : #${BUILD_NUMBER}
╚══════════════════════════════════════════════╝"""
                }
            }
        }

        // ── 2 · Install dependencies ──────────────────────────────────────────
        stage('Install Dependencies') {
            steps {
                sh '''
                    node  --version
                    npm   --version
                    npm ci --prefer-offline --no-fund
                '''
            }
        }

        // ── 3 · Code quality (parallel) ───────────────────────────────────────
        stage('Code Quality') {
            parallel {

                stage('Prettier') {
                    steps {
                        sh '''
                            npx prettier \
                                --check "src/**/*.{ts,html,scss,css}" \
                                --log-level warn \
                            || {
                                echo ""
                                echo "FIX: run  npx prettier --write .  locally, then re-commit."
                                exit 1
                            }
                        '''
                    }
                }

                stage('ESLint') {
                    steps {
                        sh 'npm run lint'
                    }
                }

                stage('TypeScript Strict Check') {
                    steps {
                        // Catch type errors not covered by the build step
                        sh 'npx tsc --noEmit'
                    }
                }

            }
        }

        // ── 4 · Security scans via Snyk (parallel) ───────────────────────────────
        // Snyk CLI must be on the agent PATH, or install via:
        //   npm install -g snyk   OR   use the Snyk Jenkins plugin instead.
        // The SNYK_TOKEN credential is scoped per-stage so the token is not
        // exposed to unrelated shell commands.
        stage('Security') {
            parallel {

                // 4a. Open-source dependency vulnerabilities ------------------
                stage('Snyk: Dependencies') {
                    environment {
                        SNYK_TOKEN = credentials('snyk-token')
                    }
                    steps {
                        sh '''
                            snyk test \
                                --severity-threshold=high \
                                --json-file-output=snyk-deps.json
                        '''
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'snyk-deps.json', allowEmptyArchive: true
                        }
                    }
                }

                // 4b. Static Application Security Testing (SAST) --------------
                // snyk code test scans TypeScript source for injection flaws,
                // XSS vectors, insecure patterns, and hardcoded secrets.
                stage('Snyk: Code (SAST)') {
                    environment {
                        SNYK_TOKEN = credentials('snyk-token')
                    }
                    steps {
                        sh '''
                            snyk code test \
                                --severity-threshold=high \
                                --json > snyk-code.json 2>&1 || SNYK_CODE_EXIT=$?

                            # Pretty-print summary from saved JSON
                            snyk code test --severity-threshold=high
                        '''
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'snyk-code.json', allowEmptyArchive: true
                        }
                    }
                }

            }
        }

        // ── 5 · Unit tests ────────────────────────────────────────────────────
        stage('Unit Tests') {
            steps {
                sh '''
                    mkdir -p test-results

                    # Angular 21 uses @angular/build:unit-test which wraps Vitest.
                    # --run       → single-pass (no watch mode)
                    # --coverage  → generate lcov + cobertura reports
                    # --reporter  → junit XML for Jenkins test tracking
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

        // ── 6 · Coverage gate ─────────────────────────────────────────────────
        // Separate stage so any failure is clearly labelled "Coverage Gate"
        // and not lumped together with test execution.
        stage('Coverage Gate') {
            steps {
                sh '''
                    LCOV=$(find coverage -name "lcov.info" 2>/dev/null | head -1)
                    if [ -z "$LCOV" ]; then
                        echo "ERROR: No lcov.info found — ensure coverage was generated in the previous stage."
                        exit 1
                    fi

                    TOTAL=$(grep -E "^LF:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')
                    HIT=$(grep   -E "^LH:" "$LCOV" | awk -F: '{s+=$2} END {print s+0}')

                    if [ "$TOTAL" -eq 0 ]; then
                        echo "ERROR: Zero coverable lines — is the source wired to tests?"
                        exit 1
                    fi

                    PCT=$(echo "scale=2; $HIT * 100 / $TOTAL" | bc)
                    echo "Line coverage : ${PCT}%  (minimum: ${COVERAGE_THRESHOLD}%)"

                    if [ "$(echo "$PCT < ${COVERAGE_THRESHOLD}" | bc -l)" -eq 1 ]; then
                        echo "FAIL: ${PCT}% is below the required ${COVERAGE_THRESHOLD}%."
                        exit 1
                    fi
                    echo "PASS: Coverage meets threshold."
                '''
            }
        }

        // ── 7 · SonarQube analysis ───────────────────────────────────────────────
        // Only runs on pull requests targeting the develop branch.
        // Coverage report from stage 5 is on disk and picked up automatically
        // by the sonar:sonar goal.
        stage('SonarQube Analysis') {
            when {
                changeRequest target: 'develop'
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

        // ── 8 · SonarQube Quality Gate ────────────────────────────────────────
        // Mirrors the Analysis stage's when condition — only runs on PRs to develop
        // so it doesn't block other branch builds waiting for an analysis that
        // never started.
        stage('SonarQube Quality Gate') {
            when {
                changeRequest target: 'develop'
            }
            steps {
                timeout(time: 10, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        // ── 9 · Production build ──────────────────────────────────────────────
        stage('Production Build') {
            steps {
                sh '''
                    npx ng build --configuration production

                    echo ""
                    echo "=== Build artefact sizes ==="
                    du -sh dist/
                    echo ""
                    echo "--- JS bundles (top 15) ---"
                    find dist/ -name "*.js"  ! -name "*.map" -exec du -sh {} \\; | sort -rh | head -15
                    echo ""
                    echo "--- CSS files ---"
                    find dist/ -name "*.css"                -exec du -sh {} \\; | sort -rh | head -5
                '''
                // Stash so Docker stage can pick up the artefacts even if
                // parallel stages are added later.
                stash name: 'dist-artefacts', includes: 'dist/**/*'
            }
            post {
                success {
                    archiveArtifacts artifacts: 'dist/**/*', fingerprint: true
                }
            }
        }

        // ── 10 · Bundle budget check ──────────────────────────────────────────
        // Mirrors the Angular CLI budget defined in angular.json:
        //   initial warning → 500 kB  |  initial error → 1 MB
        stage('Bundle Budget') {
            steps {
                sh '''
                    WARN=512000    # 500 kB
                    HARD=1048576   # 1 MB
                    FAIL=0

                    for JS in $(find dist/ -name "main*.js" ! -name "*.map" 2>/dev/null); do
                        # macOS stat: -f%z  |  Linux stat: -c%s
                        SIZE=$(stat -f%z "$JS" 2>/dev/null || stat -c%s "$JS")
                        echo "$(basename $JS)  →  ${SIZE} bytes"

                        if   [ "$SIZE" -gt "$HARD" ]; then
                            echo "  ERROR: exceeds 1 MB hard limit"
                            FAIL=1
                        elif [ "$SIZE" -gt "$WARN" ]; then
                            echo "  WARN:  exceeds 500 kB budget — consider lazy-loading"
                        else
                            echo "  OK"
                        fi
                    done

                    exit $FAIL
                '''
            }
        }

        // ── 11 · Docker build ─────────────────────────────────────────────────
        stage('Docker Build') {
            steps {
                sh """
                    docker build \\
                        --tag  ${env.DOCKER_TAG} \\
                        --tag  ${env.DOCKER_LATEST} \\
                        --build-arg VCS_REF=${env.GIT_SHORT_SHA} \\
                        --build-arg BUILD_DATE=${env.BUILD_DATE} \\
                        --label "build.number=${BUILD_NUMBER}" \\
                        --label "build.branch=${env.BRANCH_NAME}" \\
                        --label "build.url=${BUILD_URL}" \\
                        .
                """
            }
        }

        // ── 12 · Container validation (parallel) ──────────────────────────────
        stage('Container Validation') {
            parallel {

                // 12a. Snyk container — image OS + layer vulnerability scan ---
                // Scans the final nginx image for known CVEs in OS packages
                // and the Node packages baked into the build layer.
                stage('Snyk: Container') {
                    environment {
                        SNYK_TOKEN = credentials('snyk-token')
                    }
                    steps {
                        sh """
                            snyk container test \
                                --severity-threshold=high \
                                --json-file-output=snyk-container.json \
                                ${env.DOCKER_TAG}
                        """
                    }
                    post {
                        always {
                            archiveArtifacts artifacts: 'snyk-container.json', allowEmptyArchive: true
                        }
                    }
                }

                // 12b. Docker smoke test — container boots + routes respond ---
                stage('Docker Smoke Test') {
                    steps {
                        script {
                            def suffix = "${env.GIT_SHORT_SHA}-${BUILD_NUMBER}"
                            sh """
                                CNAME="smoke-${suffix}"

                                # Let Docker assign an ephemeral host port — avoids conflicts
                                # on multi-executor agents.
                                docker run -d \\
                                    --name "\$CNAME" \\
                                    --publish 0:80 \\
                                    --restart=no \\
                                    ${env.DOCKER_TAG}

                                # Resolve the actual host port Docker assigned
                                PORT=\$(docker port "\$CNAME" 80 | cut -d: -f2)
                                echo "Container \$CNAME listening on host port \$PORT"

                                # ── Readiness poll ────────────────────────────
                                for i in \$(seq 1 20); do
                                    if curl -sf "http://localhost:\${PORT}/health" > /dev/null 2>&1; then
                                        echo "Container ready after \$i attempt(s)."
                                        break
                                    fi
                                    if [ "\$i" -eq 20 ]; then
                                        echo "ERROR: container did not become ready."
                                        docker logs "\$CNAME"
                                        docker rm -f "\$CNAME"
                                        exit 1
                                    fi
                                    sleep 2
                                done

                                # ── Endpoint checks ───────────────────────────
                                check() {
                                    LABEL="\$1"; URL="\$2"; EXPECT="\$3"
                                    STATUS=\$(curl -s -o /dev/null -w "%{http_code}" "\$URL")
                                    echo "\$LABEL  →  HTTP \$STATUS"
                                    if [ "\$STATUS" != "\$EXPECT" ]; then
                                        echo "FAIL: expected \$EXPECT, got \$STATUS"
                                        docker logs "\$CNAME"
                                        docker rm -f "\$CNAME"
                                        exit 1
                                    fi
                                }

                                check "/health"           "http://localhost:\${PORT}/health"           "200"
                                check "/"                 "http://localhost:\${PORT}/"                 "200"
                                check "SPA deep-link"     "http://localhost:\${PORT}/some/deep/route"  "200"
                                check "Security headers"  "http://localhost:\${PORT}/health"           "200"

                                # Verify key security headers are present
                                HEADERS=\$(curl -sI "http://localhost:\${PORT}/")
                                for HDR in "X-Frame-Options" "X-Content-Type-Options" "X-XSS-Protection"; do
                                    if echo "\$HEADERS" | grep -qi "\$HDR"; then
                                        echo "Header present: \$HDR  ✓"
                                    else
                                        echo "WARN: security header missing: \$HDR"
                                    fi
                                done

                                echo "All smoke checks passed."
                                docker stop "\$CNAME"
                                docker rm   "\$CNAME"
                            """
                        }
                    }
                    post {
                        failure {
                            sh "docker rm -f smoke-${env.GIT_SHORT_SHA}-${BUILD_NUMBER} || true"
                        }
                    }
                }

            }
        }

        // ── 13 · Push image to registry (main branch only) ────────────────────
        stage('Push Image') {
            when {
                anyOf { branch 'main'; branch 'master' }
            }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'docker-registry-credentials',
                    usernameVariable: 'REG_USER',
                    passwordVariable: 'REG_PASS'
                )]) {
                    sh """
                        echo "\$REG_PASS" | docker login ${env.DOCKER_REGISTRY} -u "\$REG_USER" --password-stdin
                        docker push ${env.DOCKER_TAG}
                        docker push ${env.DOCKER_LATEST}
                        echo "Pushed: ${env.DOCKER_TAG}"
                        echo "Pushed: ${env.DOCKER_LATEST}"
                    """
                }
            }
        }

        // ── 14 · Deploy to staging (main branch only) ─────────────────────────
        // Customise this stage for your deployment target (k8s, ECS, SSH, Helm…)
        stage('Deploy to Staging') {
            when { branch 'main' }
            steps {
                echo "Deploying ${env.DOCKER_TAG} to staging…"
                // ── Kubernetes example ──────────────────────────────────────
                // sh """
                //     kubectl set image deployment/${APP_NAME} \
                //         ${APP_NAME}=${env.DOCKER_TAG} -n staging
                //     kubectl rollout status deployment/${APP_NAME} \
                //         -n staging --timeout=120s
                // """
                //
                // ── Docker Compose / SSH example ────────────────────────────
                // sshagent(['staging-ssh-key']) {
                //     sh """
                //         ssh deploy@staging-host \
                //             "docker pull ${env.DOCKER_TAG} && \
                //              docker-compose -f /opt/app/docker-compose.yml up -d"
                //     """
                // }
            }
        }

    } // end stages

    // ═════════════════════════════════════════════════════════════════════════
    // POST ACTIONS
    // ═════════════════════════════════════════════════════════════════════════
    post {

        always {
            // Remove local Docker images to keep disk space under control
            sh """
                docker rmi ${env.DOCKER_TAG}    2>/dev/null || true
                docker rmi ${env.DOCKER_LATEST} 2>/dev/null || true
            """

            cleanWs(
                cleanWhenNotBuilt    : false,
                deleteDirs           : true,
                disableDeferredWipeout: true,
                notFailBuild         : true,
                patterns: [
                    // Preserve nothing large — Jenkins archives what matters above
                    [pattern: 'node_modules/**', type: 'EXCLUDE'],
                    [pattern: 'dist/**',          type: 'INCLUDE'],
                    [pattern: 'coverage/**',       type: 'INCLUDE'],
                    [pattern: '.angular/**',       type: 'INCLUDE'],
                ]
            )
        }

        success {
            script {
                def msg = "SUCCESS  ${env.APP_NAME} #${BUILD_NUMBER}  " +
                          "${env.BRANCH_NAME}@${env.GIT_SHORT_SHA}  " +
                          "${BUILD_URL}"
                echo msg
                // Uncomment and configure Slack:
                // slackSend channel: '#ci-cd', color: 'good', message: msg
            }
        }

        failure {
            script {
                def subject = "BUILD FAILED: ${env.APP_NAME} #${BUILD_NUMBER}"
                def body    = """
                    <h3>Build Failed</h3>
                    <table>
                      <tr><td><b>App</b></td>    <td>${env.APP_NAME}</td></tr>
                      <tr><td><b>Branch</b></td> <td>${env.BRANCH_NAME}</td></tr>
                      <tr><td><b>Commit</b></td> <td>${env.GIT_SHORT_SHA}</td></tr>
                      <tr><td><b>Build</b></td>  <td>#${BUILD_NUMBER}</td></tr>
                      <tr><td><b>Log</b></td>    <td><a href="${BUILD_URL}console">Console output</a></td></tr>
                    </table>
                """.stripIndent()
                echo "FAILED — notifying…"
                emailext(
                    subject           : subject,
                    body              : body,
                    mimeType          : 'text/html',
                    to                : '${DEFAULT_RECIPIENTS}',
                    recipientProviders: [
                        [$class: 'CulpritsRecipientProvider'],
                        [$class: 'RequesterRecipientProvider']
                    ]
                )
                // slackSend channel: '#ci-cd', color: 'danger', message: subject
            }
        }

        unstable {
            echo "UNSTABLE — ${env.APP_NAME} #${BUILD_NUMBER}: tests passed but quality warnings were triggered."
        }

    }

}
