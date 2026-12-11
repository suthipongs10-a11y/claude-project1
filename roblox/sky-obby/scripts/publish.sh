#!/usr/bin/env bash
# Build ไฟล์ place ด้วย Rojo แล้ว publish ขึ้น Roblox ผ่าน Open Cloud
# ใช้: ./scripts/publish.sh            (publish จริง)
#      ./scripts/publish.sh --saved    (เซฟเป็นเวอร์ชันร่าง ยังไม่ปล่อยให้คนเล่น)
set -euo pipefail
cd "$(dirname "$0")/.."
source ./roblox.config

: "${ROBLOX_UNIVERSE_ID:?ใส่ ROBLOX_UNIVERSE_ID ใน roblox.config ก่อน}"
: "${ROBLOX_PLACE_ID:?ใส่ ROBLOX_PLACE_ID ใน roblox.config ก่อน}"

VERSION_TYPE=Published
[ "${1:-}" = "--saved" ] && VERSION_TYPE=Saved

mkdir -p build
rojo build -o build/sky-obby.rbxl

# บน Claude cloud: proxy ใส่ API key จริงให้เอง ค่า placeholder ด้านล่างจะถูกแทนที่
# บนเครื่องตัวเอง: export ROBLOX_API_KEY=... ก่อนรัน
curl --fail-with-body -sS -X POST \
  "https://apis.roblox.com/universes/v1/${ROBLOX_UNIVERSE_ID}/places/${ROBLOX_PLACE_ID}/versions?versionType=${VERSION_TYPE}" \
  -H "x-api-key: ${ROBLOX_API_KEY:-injected-by-proxy}" \
  -H "Content-Type: application/octet-stream" \
  --data-binary @build/sky-obby.rbxl
echo
echo "เสร็จ: ${VERSION_TYPE} -> https://www.roblox.com/games/${ROBLOX_PLACE_ID}"
