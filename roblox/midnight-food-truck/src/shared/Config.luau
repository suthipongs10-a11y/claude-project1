--!strict
-- ค่าปรับสมดุลเกมทั้งหมดอยู่ที่นี่
local Config = {}

export type Recipe = { station: string, items: { string }, cook: number, burn: number?, price: number, night: number }

-- burn = วินาทีหลังสุกก่อนไหม้ (nil = ไม่ไหม้)
Config.Recipes = {
	mooping = { station = "grill", items = { "pork" }, cook = 6, burn = 16, price = 24, night = 1 },
	thaitea = { station = "drink", items = { "tea", "milk" }, cook = 3, price = 26, night = 1 },
	padthai = { station = "wok", items = { "noodles", "shrimp", "egg" }, cook = 7, burn = 18, price = 46, night = 2 },
	somtam = { station = "mortar", items = { "papaya", "chili" }, cook = 4, price = 32, night = 3 },
	mangorice = { station = "plate", items = { "mango", "rice" }, cook = 2, price = 34, night = 4 },
} :: { [string]: Recipe }
Config.RecipeOrder = { "mooping", "thaitea", "padthai", "somtam", "mangorice" }

-- เปรต, นางตานี, นางรำ, ผีเด็กจุก
Config.Ghosts = { "tani", "pret", "ram", "kid" }

Config.NightLength = 200
Config.LastCall = 28 -- หยุดปล่อยลูกค้าก่อนปิดร้านกี่วินาที
Config.ResultsTime = 14
Config.WalkTime = 6
Config.MaxHearts = 5
Config.Slots = 5
Config.GhostReward = 40
Config.HauntSeconds = 6

function Config.spawnInterval(night: number, players: number): number
	return math.max(8, 19 * 0.93 ^ (night - 1)) / (1 + 0.6 * (players - 1))
end
function Config.patience(night: number): number
	return math.max(36, 62 - 2.5 * (night - 1))
end
function Config.ghostChance(night: number): number
	return math.min(0.32, 0.16 + 0.025 * (night - 1))
end
-- โอกาสที่ผีปลอมตัวเป็นคนธรรมดา (คืนแรกไม่ปลอม เพื่อสอนเล่น)
function Config.disguiseChance(night: number): number
	return if night <= 1 then 0 else math.min(0.8, 0.25 + 0.1 * (night - 2))
end
function Config.quota(night: number, players: number): number
	local base = math.min(640, 200 + 42 * (night - 1))
	return math.floor(base * (1 + 0.5 * (players - 1)) / 5 + 0.5) * 5
end

Config.UpgradeOrder = { "stove", "charm", "shoes", "tips" }
Config.Upgrades = {
	stove = { max = 5, cost = 120, grow = 1.7, per = 0.08 }, -- ปรุงเร็วขึ้น
	charm = { max = 5, cost = 100, grow = 1.7, per = 0.07 }, -- ลูกค้าใจเย็นขึ้น
	shoes = { max = 5, cost = 80, grow = 1.6, per = 1 }, -- เดินเร็วขึ้น (เฉพาะตัว)
	tips = { max = 5, cost = 150, grow = 1.75, per = 0.06 }, -- รายได้เพิ่ม
}
function Config.upgradeCost(id: string, level: number): number?
	local u = (Config.Upgrades :: any)[id]
	if not u or level >= u.max then
		return nil
	end
	return math.floor(u.cost * u.grow ^ level / 5 + 0.5) * 5
end
Config.WalkSpeed = 18

return Config
