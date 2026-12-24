-- ฉากเรียงตัวละครและอาหารไว้ตรวจภาพ: lune run tools/preview-characters out.json
local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")
local load = require("./loader").new()
local R = require("@lune/roblox")
local Npc, Food, Kit = load("src/shared/NpcBuilder"), load("src/shared/FoodModels"), load("src/shared/Kit")
local root = R.Instance.new("Folder")
local g = Kit.group(root, "Stage")
g:box(80, 1, 40, 0, -0.5, 0, "57534e", "Concrete")
local looks = {
	{ seed = 3 },
	{ seed = 14 },
	{ seed = 55 },
	{ seed = 71 },
	{ seed = 9 },
	{ ghost = "tani", seed = 1 },
	{ ghost = "ram", seed = 1 },
	{ ghost = "pret", seed = 1 },
	{ ghost = "kid", seed = 1 },
	{ ghost = "tani", disguised = true, seed = 21 },
	{ ghost = "ram", disguised = true, seed = 33 },
	{ ghost = "pret", disguised = true, seed = 47 },
	{ ghost = "kid", disguised = true, seed = 62 },
}
for i, l in looks do
	local m, _, fl = Npc.build(l, R.CFrame.new(18 - (i - 1) * 3, fl and 0.9 or 0, 0), true)
	m.Parent = root
end
local ids = { "padthai", "mooping", "thaitea", "somtam", "mangorice", "redsoda", "burnt", "noodles", "shrimp", "egg", "pork", "papaya", "chili", "mango", "rice", "tea", "milk" }
for i, id in ids do
	local m = Food.build(id, R.CFrame.new(100 + ((i - 1) % 6) * 2.4, 0.05, ((i - 1) // 6) * 2.4), true)
	m.Parent = root
end
g:box(30, 1, 20, 106, -0.5, 3, "8c5a2e", "Wood")
for _, p in { { 0, 9, -9 }, { -12, 9, -9 }, { 12, 9, -9 }, { 104, 6, 4 }, { 110, 6, 1 } } do
	Kit.light(g:box(0.1, 0.1, 0.1, p[1], p[2], p[3], "ffffff", nil, { t = 0.99 }), "ffe8c8", 40, 3)
end
load("tools/export-preview")(root, process.args[1], fs, serde)
