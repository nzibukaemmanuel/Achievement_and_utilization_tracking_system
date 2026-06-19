#!/usr/bin/env bash
# Export every dashboard from a remote Grafana folder into ./dashboards/*.json
# so the local stack auto-provisions them (see provisioning/dashboards/dashboards.yml).
#
# Needs a Grafana API token (service account) with Viewer access:
#   Grafana UI -> Administration -> Users and access -> Service accounts
#   -> Add service account -> Add token -> copy the glsa_... value.
#
# Usage:
#   GRAFANA_TOKEN=glsa_xxx ./export-dashboards.sh
#   GRAFANA_TOKEN=glsa_xxx FOLDER_UID=dfplqw74fd69se ./export-dashboards.sh
set -euo pipefail

GRAFANA_URL="${GRAFANA_URL:-https://grafana-dashboard.amalitech-dev.net}"
FOLDER_UID="${FOLDER_UID:-dfplqw74fd69se}"
TOKEN="${GRAFANA_TOKEN:?Set GRAFANA_TOKEN to a Grafana service-account token (glsa_...)}"
OUT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/dashboards"

mkdir -p "$OUT_DIR"
auth=(-H "Authorization: Bearer $TOKEN")

echo "Listing dashboards in folder $FOLDER_UID ..."
uids=$(curl -fsS "${auth[@]}" \
  "$GRAFANA_URL/api/search?folderUIDs=$FOLDER_UID&type=dash-db" | jq -r '.[].uid')

if [ -z "$uids" ]; then
  echo "No dashboards found in that folder (is the UID right? is it actually a folder?)."
  exit 1
fi

for uid in $uids; do
  # Fetch full model, strip the instance-specific id so it provisions cleanly.
  json=$(curl -fsS "${auth[@]}" "$GRAFANA_URL/api/dashboards/uid/$uid")
  slug=$(echo "$json" | jq -r '.meta.slug // .dashboard.uid')
  echo "$json" | jq '.dashboard | .id = null' > "$OUT_DIR/$slug.json"
  echo "  saved dashboards/$slug.json"
done

echo "Done. Restart the stack to load them:  docker compose restart grafana"
