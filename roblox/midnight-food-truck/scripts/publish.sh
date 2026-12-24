#!/usr/bin/env bash
# อัปโหลดไฟล์เกมผ่าน Open Cloud
#   ./scripts/publish.sh              เซฟเป็นร่าง ยังไม่ปล่อยให้คนเล่น
#   ./scripts/publish.sh --release    ปล่อยเวอร์ชันจริง
set -euo pipefail
cd "$(dirname "$0")/.."
source ./roblox.config
: "${ROBLOX_UNIVERSE_ID:?ใส่ ROBLOX_UNIVERSE_ID ใน roblox.config ก่อน}"
: "${ROBLOX_PLACE_ID:?ใส่ ROBLOX_PLACE_ID ใน roblox.config ก่อน}"
TYPE=Saved
[ "${1:-}" = "--release" ] && TYPE=Published
# บน Claude cloud proxy จะใส่ key จริงให้ บนเครื่องตัวเองให้ export ROBLOX_API_KEY ก่อน
curl --fail-with-body -sS -X POST \
  "https://apis.roblox.com/universes/v1/${ROBLOX_UNIVERSE_ID}/places/${ROBLOX_PLACE_ID}/versions?versionType=${TYPE}" \
  -H "x-api-key: ${ROBLOX_API_KEY:-injected-by-proxy}" \
  -H "Content-Type: application/octet-stream" \
  --data-binary @MidnightFoodTruck.rbxl
echo
echo "${TYPE}: https://www.roblox.com/games/${ROBLOX_PLACE_ID}"
