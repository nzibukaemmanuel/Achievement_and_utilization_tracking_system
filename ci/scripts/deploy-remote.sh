#!/usr/bin/env bash
# Executed on the frontend EC2 host by SSM AWS-RunShellScript.
# The Jenkinsfile prepends an `export VAR='...'` preamble for each required
# value before sending this script to the host.
#
# Required env vars:
#   OBS_BUNDLE     base64-encoded tarball of the observability/ directory
#   BACKEND_HOST   private IP of the backend (substituted into prometheus.yml)
#   BACKEND_PORT   backend app port
#   REGISTRY       ECR registry hostname
#   DEPLOY_IMAGE   full image:tag to deploy
#   AWS_REGION     AWS region for ECR login
#   APP_PORT       host port to publish the container on
#   CONTAINER      container name
set -euo pipefail

WORKDIR="/home/ec2-user/auts"
mkdir -p "$WORKDIR"
cd "$WORKDIR"

echo "Updating observability configurations..."
echo "$OBS_BUNDLE" | base64 -d | tar -xzf -

# Inject real backend IP into Prometheus config
sed -i "s/BACKEND_IP/${BACKEND_HOST}/g" observability/prometheus/prometheus.yml

docker-compose -f observability/docker-compose.yml up -d --remove-orphans

echo "Deploying application container..."
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$REGISTRY"

docker pull "$DEPLOY_IMAGE"
docker rm -f "$CONTAINER" 2>/dev/null || true
docker run -d --name "$CONTAINER" --restart unless-stopped \
  -e BACKEND_HOST="$BACKEND_HOST" \
  -e BACKEND_PORT="$BACKEND_PORT" \
  -p "${APP_PORT}":8080 "$DEPLOY_IMAGE"

docker image prune -f
