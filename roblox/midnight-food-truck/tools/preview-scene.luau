-- แมพเต็ม + ลูกค้ายืนรอ สำหรับเรนเดอร์ตรวจภาพ: lune run tools/preview-scene out.json
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local R = require("@lune/roblox")
local load = require("./loader").new()
local map = load("map/init_map")()
local Npc, Food = load("src/shared/NpcBuilder"), load("src/shared/FoodModels")
local function put(look, x, z, yaw)
	local m, _, fl = Npc.build(look, R.CFrame.new(x, fl and 1.05 or 0.15, z) * R.CFrame.Angles(0, math.rad(yaw), 0), true)
	m.Parent = map
end
put({ seed = 14 }, -11, 19.5, 0)
put({ ghost = "tani", disguised = true, seed = 21 }, -5.5, 19.5, 0)
put({ ghost = "ram", seed = 2 }, 0, 19.5, 0)
put({ seed = 55 }, 5.5, 19.5, 0)
put({ ghost = "pret", seed = 2 }, 11, 19.5, 0)
put({ seed = 71 }, 30, 28, 90)
put({ ghost = "kid", seed = 3 }, -28, 28, -90)
put({ seed = 9 }, 1, 5.5, 180) -- แทนผู้เล่นในครัว
Food.build("padthai", R.CFrame.new(1, 2.9, 7.4), true, 1.15).Parent = map
Food.build("mooping", R.CFrame.new(-2.3, 4.6, 1.4), true).Parent = map
if process.args[2] == "player" then
	map.Shop.FoodTruck.Awning:Destroy() -- เหมือนที่ไคลเอนต์ซ่อนตอนกล้องอยู่ใต้กันสาด
end
load("tools/export-preview")(map, process.args[1], fs, serde)
