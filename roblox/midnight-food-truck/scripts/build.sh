#!/usr/bin/env bash
# สร้างแมพ → ประกอบไฟล์เกม → เทสต์ (ต้องมี lune และ rojo)
set -euo pipefail
cd "$(dirname "$0")/.."
lune run tools/build-map
rojo build -o MidnightFoodTruck.rbxl
lune run tests/run | tail -2
lune run tests/integration MidnightFoodTruck.rbxl | tail -2
