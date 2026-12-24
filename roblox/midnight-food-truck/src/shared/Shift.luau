--!strict
-- กติกาหนึ่งคืน: ลูกค้าเข้า รอ เสิร์ฟ ผี หัวใจ เงิน คอมโบ (ไม่พึ่ง Roblox API)
local Config = require("./Config")
local Shift = {}
Shift.__index = Shift

export type Customer = {
	id: number,
	slot: number,
	recipe: string,
	ghost: string?,
	disguised: boolean,
	seed: number,
	from: number, -- เดินมาจากฝั่งไหน -1/1
	arriveAt: number,
	patience: number,
	deadline: number,
}
export type Event = { type: string, slot: number?, customer: Customer?, coins: number?, combo: number? }

function Shift.new(opts: { night: number, players: number, patienceMul: number?, tipsMul: number?, now: number, random: () -> number })
	local self = setmetatable({}, Shift) :: any
	self.night = opts.night
	self.players = opts.players
	self.patienceMul = opts.patienceMul or 1
	self.tipsMul = opts.tipsMul or 1
	self.random = opts.random
	self.startAt = opts.now
	self.endAt = opts.now + Config.NightLength
	self.nextSpawn = opts.now + 1
	self.customers = {} :: { [number]: Customer } -- ตามช่อง
	self.count = 0
	self.hearts = Config.MaxHearts
	self.coins = 0
	self.combo = 0
	self.bestCombo = 0
	self.served = 0
	self.lost = 0
	self.appeased = {} :: { [string]: number }
	self.sinceGhost = 0
	self.quota = Config.quota(opts.night, opts.players)
	self.over = false
	return self
end

function Shift:menu(): { string }
	local out = {}
	for _, id in Config.RecipeOrder do
		if Config.Recipes[id].night <= self.night then
			table.insert(out, id)
		end
	end
	return out
end

function Shift:_pick(list: { any }): any
	return list[math.min(#list, 1 + math.floor(self.random() * #list))]
end

function Shift:_spawn(now: number): Customer?
	local free = {}
	for i = 1, Config.Slots do
		if not self.customers[i] then
			table.insert(free, i)
		end
	end
	if #free == 0 then
		return nil
	end
	self.count += 1
	-- คืนแรก: ลูกค้าคนที่ 3 เป็นผีเสมอ เพื่อสอนเรื่องน้ำแดง
	local isGhost
	if self.night == 1 and self.count <= 3 then
		isGhost = self.count == 3
	else
		isGhost = self.random() < Config.ghostChance(self.night) or self.sinceGhost >= 7
	end
	self.sinceGhost = if isGhost then 0 else self.sinceGhost + 1
	local patience = Config.patience(self.night) * self.patienceMul
	local c: Customer = {
		id = self.count,
		slot = self:_pick(free),
		recipe = self:_pick(self:menu()),
		ghost = if isGhost then self:_pick(Config.Ghosts) else nil,
		disguised = isGhost and self.random() < Config.disguiseChance(self.night),
		seed = math.floor(self.random() * 1e6),
		from = if self.random() < 0.5 then -1 else 1,
		arriveAt = now + Config.WalkTime,
		patience = patience,
		deadline = now + Config.WalkTime + patience,
	}
	self.customers[c.slot] = c
	return c
end

function Shift:_loseHeart()
	self.hearts = math.max(0, self.hearts - 1)
	self.combo = 0
	self.lost += 1
end

function Shift:step(now: number): { Event }
	local events: { Event } = {}
	if self.over then
		return events
	end
	for slot = 1, Config.Slots do
		local c = self.customers[slot]
		if c and now >= c.deadline then
			self.customers[slot] = nil
			self:_loseHeart()
			table.insert(events, { type = if c.ghost then "haunt" else "timeout", slot = slot, customer = c })
		end
	end
	local open = now < self.endAt - Config.LastCall
	if open and now >= self.nextSpawn then
		local c = self:_spawn(now)
		if c then
			table.insert(events, { type = "spawn", slot = c.slot, customer = c })
			local jitter = 0.8 + self.random() * 0.4
			self.nextSpawn = now + Config.spawnInterval(self.night, self.players) * jitter
		else
			self.nextSpawn = now + 1.5
		end
	end
	-- จบคืน: หมดหัวใจ / หมดเวลา / ลูกค้ารอบสุดท้ายหมดแล้ว
	if self.hearts <= 0 or now >= self.endAt or (not open and next(self.customers) == nil) then
		self.over = true
		table.insert(events, { type = "end" })
	end
	return events
end

-- เสิร์ฟของในมือให้ช่อง slot คืน (ของในมือใหม่, เหตุการณ์)
function Shift:serve(slot: number, held: string?, now: number): (string?, Event?)
	local c: Customer? = self.customers[slot]
	if self.over or not c or now < c.arriveAt then
		return held, { type = "no_customer", slot = slot }
	end
	if not held then
		return nil, { type = "empty_hands", slot = slot }
	end
	if c.ghost then
		if held == "redsoda" then
			self.customers[slot] = nil
			self.appeased[c.ghost] = (self.appeased[c.ghost] or 0) + 1
			self.combo += 1
			self.bestCombo = math.max(self.bestCombo, self.combo)
			local coins = math.floor(Config.GhostReward * self.tipsMul + 0.5)
			self.coins += coins
			return nil, { type = "appease", slot = slot, customer = c, coins = coins, combo = self.combo }
		elseif Config.Recipes[held] then
			-- เผลอเสิร์ฟอาหารให้ผี!
			self.customers[slot] = nil
			self:_loseHeart()
			return nil, { type = "haunt", slot = slot, customer = c }
		end
		return held, { type = "refuse", slot = slot, customer = c }
	end
	if held == c.recipe then
		self.customers[slot] = nil
		self.combo += 1
		self.bestCombo = math.max(self.bestCombo, self.combo)
		self.served += 1
		local left = math.clamp((c.deadline - now) / c.patience, 0, 1)
		local mult = (1 + 0.5 * left) * (1 + math.min(self.combo - 1, 10) * 0.04) * self.tipsMul
		local coins = math.floor(Config.Recipes[held].price * mult + 0.5)
		self.coins += coins
		return nil, { type = "served", slot = slot, customer = c, coins = coins, combo = self.combo }
	end
	-- ให้ผิด: ใจร้อนขึ้น
	c.deadline -= c.patience * 0.1
	return held, { type = if held == "redsoda" then "confused" else "refuse", slot = slot, customer = c }
end

function Shift:stars(): number
	if self.hearts <= 0 or self.coins < self.quota then
		return 0
	elseif self.coins >= self.quota * 1.8 then
		return 3
	elseif self.coins >= self.quota * 1.35 then
		return 2
	end
	return 1
end

return Shift
