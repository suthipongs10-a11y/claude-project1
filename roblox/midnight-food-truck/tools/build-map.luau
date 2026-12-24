-- สร้างแมพทั้งหมดเป็น instance จริง → assets/Map.rbxm  (และ JSON สำหรับเรนเดอร์ตรวจภาพ ถ้าใส่ path)
-- ใช้: lune run tools/build-map [preview.json]
local fs = require("@lune/fs")
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local serde = require("@lune/serde")
local load = require("./loader").new()

local map = load("map/init_map")()
local stats = { parts = 0, lights = 0, emitters = 0, guis = 0 }
for _, d in map:GetDescendants() do
	if d:IsA("BasePart") then
		stats.parts += 1
	elseif d:IsA("Light") then
		stats.lights += 1
	elseif d:IsA("ParticleEmitter") then
		stats.emitters += 1
	elseif d:IsA("SurfaceGui") then
		stats.guis += 1
	end
end
fs.writeDir("assets")
fs.writeFile("assets/Map.rbxm", roblox.serializeModel({ map }))
print(`parts={stats.parts} lights={stats.lights} emitters={stats.emitters} signs={stats.guis}`)

local out = process.args[1]
if out then
	load("tools/export-preview")(map, out, fs, serde)
end
