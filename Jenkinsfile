@Library('arms-libraries') _

pipeline {

    agent any

    tools { nodejs 'node24' }

    stages {

        stage('Setup Pipeline') {
            steps {
                armsSetupPipeline(
                    appName:       'achievement-utilization-tracking-frontend',
                    serviceType:   'microfrontend',
                    vaultEnvPaths: [
                        'secret/{env}/arms-microfrontend/{appName}'
                    ]
                )
            }
        }

        stage('Branch name validation') {
            when { changeRequest() }
            steps { armsBranchNameValidator() }
        }

        stage('Packages Validation') {
            when { changeRequest() }
            steps { armsNodePackagesValidator() }
        }

        stage('Check Linters') {
            when { changeRequest() }
            steps { armsNodeLintChecker(useNpmToken: true) }
        }

        stage('Run Tests') {
            when { changeRequest target: 'develop' }
            steps {
                armsNodeTestRunner(
                    packageManager:         'yarn',
                    enableCorepack:         true,
                    corepackPrepareVersion: '4.14.1',
                    testScript:             'test',
                    useNpmToken:            true
                )
            }
        }

        stage('SonarQube Code Analysis') {
            when { changeRequest target: 'develop' }
            steps { sonarQubeAnalysis() }
        }

        stage('SonarQube Code Quality') {
            when { changeRequest target: 'develop' }
            steps { sonarQubeQualityGate() }
        }

        stage('Install Dependencies') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps {
                armsInstallNodeDependencies(
                    packageManager:         'yarn',
                    enableCorepack:         true,
                    corepackPrepareVersion: '4.14.1',
                    useNpmToken:            true
                )
            }
        }

        stage('Build Application') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps {
                armsBuildNodeApplication(
                    packageManager:        'yarn',
                    buildScript:           'build',
                    useCredentials:        false,
                    environmentTargetFile: 'src/environments/environment.ts'
                )
            }
        }

        stage('Build Image') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps { buildDockerImageWithCleanup() }
        }

        stage('Scan Image') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps { armsTrivyImageScan() }
        }

        stage('Push to ECR') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps { armsPushDockerImage() }
        }

        stage('Deploy') {
            when { anyOf { branch 'testing'; branch 'staging'; branch 'production' } }
            steps { armsHelmDeploy() }
        }
    }

    post { always { armsPostWork() } }
}
