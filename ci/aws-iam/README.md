# Jenkins → AWS IAM role-based access (auts-frontend)

Migrates the `Fetch Backend Endpoint`, `Docker Build & Push`, `Deploy to EC2`,
and `Post-Deployment Verification` stages off long-lived `aws-{env}-creds`
access keys onto short-lived STS `AssumeRole` credentials, per
[Jenkins → AWS: Migration to IAM Role-Based Access](https://amali-tech.atlassian.net/wiki/spaces/DE2/pages/2890006551).

One pipeline role per environment/account (dev, staging, prod), since each
already uses a separate AWS account today.

| Env | Role name | Jenkins credential ID |
| --- | --- | --- |
| dev | `JenkinsAutsDevPipelineRole` | `auts-dev-deployment-role-arn` |
| staging | `JenkinsAutsStagingPipelineRole` | `auts-staging-deployment-role-arn` |
| prod | `JenkinsAutsProdPipelineRole` | `auts-prod-deployment-role-arn` |

## 1. Create each role (per account)

For each environment, in that environment's AWS account:

```sh
aws iam create-role \
  --role-name Jenkins<Env>PipelineRole \
  --assume-role-policy-document file://trust-policy.json

aws iam put-role-policy \
  --role-name Jenkins<Env>PipelineRole \
  --policy-name auts-frontend-pipeline-permissions \
  --policy-document file://<env>-permissions-policy.json
```

`trust-policy.json` is identical across all three roles — it trusts the
shared `JenkinsAgentRole` (`arn:aws:iam::816069128355:role/jenkins-util-role`).

Before applying, fill in each `<..._ACCOUNT_ID>` placeholder in the
`*-permissions-policy.json` files with that environment's AWS account ID, and
`<SSM_KMS_KEY_ID>` with the KMS key used to encrypt the `loki_username` /
`loki_password` SecureString SSM parameters (skip that statement entirely if
those parameters use the default `alias/aws/ssm` key and your account already
grants implicit decrypt for it — confirm the correct behavior for your key
before removing the statement).

The permissions policies were scoped from what the pipeline code actually
calls under AWS credentials:
- `ssm:GetParameter` (+ `kms:Decrypt` for the two SecureString params) on
  `/achievement-util/<env>/*`
- ECR auth + push/pull on the `auts-frontend-<env>` repository only
- `sts:GetCallerIdentity` (used to resolve the ECR registry hostname)
- `ssm:SendCommand` / `GetCommandInvocation` / `ListCommands` /
  `ListCommandInvocations` for the SSM-based EC2 deploy step

`ssm:SendCommand`'s EC2 instance resource is left as `instance/*` since the
instance ID is resolved dynamically at runtime from SSM Parameter Store —
narrow it to the specific instance ARN once you have a stable instance ID.

## 2. Set the Jenkins credential (per environment)

Per [Section 4.2 of the migration doc](https://amali-tech.atlassian.net/wiki/spaces/DE2/pages/2890006551),
configure this once at the highest-level Jenkins item that contains this
pipeline (folder / multibranch pipeline), not per-build:

1. Open **Credentials** on that folder/multibranch item (the item-scoped
   store, not the global one).
2. Add a credential:
   - **Kind:** Secret text
   - **Secret:** the role ARN, e.g. `arn:aws:iam::<DEV_ACCOUNT_ID>:role/JenkinsAutsDevPipelineRole`
   - **ID:** `auts-dev-deployment-role-arn`
3. Repeat for `auts-staging-deployment-role-arn` and `auts-prod-deployment-role-arn`.

## 3. Send to the Jenkins Management Team (doc Section 7)

For each environment:
1. Project name: `auts`
2. AWS account ID
3. Role ARN: `arn:aws:iam::<ACCOUNT_ID>:role/Jenkins<Env>PipelineRole`
4. Confirmation the trust policy (above) is attached, allowing
   `JenkinsAgentRole` to assume it

## 4. Cutover

Once all three role ARNs are set as Jenkins credentials and a test deploy
succeeds per environment, the old `aws-dev-creds` / `aws-staging-creds` /
`aws-prod-creds` AWS-credential-type entries in Jenkins can be deleted — the
Jenkinsfile no longer references them.
