--!strict
-- เซฟผู้เล่น: ถ้าโหลดไม่สำเร็จจะไม่เซฟทับเด็ดขาด
local DataStoreService = game:GetService("DataStoreService")
local SaveData = {}

export type Profile = {
	coins: number,
	night: number,
	upgrades: { [string]: number },
	book: { [string]: number },
	served: number,
}

local store: any = nil
pcall(function()
	store = DataStoreService:GetDataStore("MidnightFoodTruck_v1")
end)

local profiles: { [Player]: Profile } = {}
local canSave: { [Player]: boolean } = {}
local saving: { [Player]: boolean } = {}

local function fresh(): Profile
	return { coins = 0, night = 1, upgrades = { stove = 0, charm = 0, shoes = 0, tips = 0 }, book = {}, served = 0 }
end

local function clean(raw: any): Profile
	local p = fresh()
	if type(raw) ~= "table" then
		return p
	end
	p.coins = math.max(0, math.floor(tonumber(raw.coins) or 0))
	p.night = math.max(1, math.floor(tonumber(raw.night) or 1))
	p.served = math.max(0, math.floor(tonumber(raw.served) or 0))
	for k in p.upgrades do
		p.upgrades[k] = math.clamp(math.floor(tonumber(raw.upgrades and raw.upgrades[k]) or 0), 0, 5)
	end
	if type(raw.book) == "table" then
		for k, v in raw.book do
			p.book[tostring(k)] = tonumber(v) or 0
		end
	end
	return p
end

function SaveData.load(player: Player): (Profile, boolean)
	local key = "p_" .. player.UserId
	for try = 1, 3 do
		if not store then
			break
		end
		local ok, raw = pcall(function()
			return store:GetAsync(key)
		end)
		if ok then
			profiles[player] = clean(raw)
			canSave[player] = true
			return profiles[player], true
		end
		if try < 3 then
			task.wait(try)
		end
	end
	profiles[player] = fresh()
	canSave[player] = false
	return profiles[player], false
end

function SaveData.get(player: Player): Profile?
	return profiles[player]
end

function SaveData.save(player: Player)
	local p = profiles[player]
	if not p or not canSave[player] or saving[player] then
		return
	end
	saving[player] = true
	local ok, err = pcall(function()
		store:UpdateAsync("p_" .. player.UserId, function()
			return p
		end)
	end)
	saving[player] = nil
	if not ok then
		warn("[SaveData] เซฟไม่สำเร็จ", player.UserId, err)
	end
end

function SaveData.release(player: Player)
	SaveData.save(player)
	profiles[player] = nil
	canSave[player] = nil
end

return SaveData
