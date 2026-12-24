-- เทสต์ทั้งหมด: lune run tests/run
local process = require("@lune/process")
local Loader = require("../tools/loader")
local load = Loader.new()
local Config, Kitchen, Shift, Guide, Strings = load("src/shared/Config"), load("src/shared/Kitchen"), load("src/shared/Shift"), load("src/shared/Guide"), load("src/shared/Strings")

local pass, fail = 0, 0
local function test(name, f)
	local ok, err = pcall(f)
	if ok then
		pass += 1
	else
		fail += 1
		print("FAIL " .. name .. ": " .. tostring(err))
	end
end
local function eq(a, b, msg)
	if a ~= b then
		error(`{msg or ""} ได้ {a} ต้องเป็น {b}`, 2)
	end
end
local function lcg(seed)
	local s = seed
	return function()
		s = (s * 16807) % 2147483647
		return s / 2147483647
	end
end

test("ครัว: ใส่ครบ → ปรุง → สุก → หยิบ", function()
	local st = Kitchen.new("w", "wok")
	local h, ev = Kitchen.interact(st, "egg", 0, 1)
	eq(h, nil)
	eq(ev, "add")
	h, ev = Kitchen.interact(st, "egg", 0, 1)
	eq(h, "egg", "ใส่ซ้ำไม่ได้")
	eq(ev, "wrong_item")
	Kitchen.interact(st, "noodles", 0, 1)
	h, ev = Kitchen.interact(st, "shrimp", 10, 1)
	eq(ev, "cook")
	h, ev = Kitchen.interact(st, nil, 12, 1)
	eq(ev, "busy")
	h, ev = Kitchen.interact(st, nil, 17, 1)
	eq(h, "padthai")
	eq(st.status, "empty")
end)
test("ครัว: ทิ้งไว้นานจะไหม้ และอัปเกรดทำให้เร็วขึ้น", function()
	local st = Kitchen.new("g", "grill")
	Kitchen.interact(st, "pork", 0, 1.4)
	assert(st.doneAt < Config.Recipes.mooping.cook)
	local h = Kitchen.interact(st, nil, 100, 1)
	eq(h, "burnt")
end)
test("ครัว: ชาไม่ไหม้", function()
	local st = Kitchen.new("d", "drink")
	Kitchen.interact(st, "tea", 0, 1)
	Kitchen.interact(st, "milk", 0, 1)
	eq(Kitchen.interact(st, nil, 9999, 1), "thaitea")
end)

local function shiftWith(ghost, seed)
	local s = Shift.new({ night = 1, players = 1, now = 0, random = lcg(seed or 5) })
	s.nextSpawn = 1e9
	s.customers[1] = { id = 1, slot = 1, recipe = "mooping", ghost = ghost, disguised = false, seed = 1, from = 1, arriveAt = 5, patience = 50, deadline = 55 }
	return s
end
test("เสิร์ฟถูกได้เงิน เสิร์ฟผิดเสียความอดทน", function()
	local s = shiftWith(nil)
	local h, ev = s:serve(1, "mooping", 2)
	eq(ev.type, "no_customer", "ยังเดินไม่ถึง")
	h, ev = s:serve(1, "padthai", 6)
	eq(ev.type, "refuse")
	eq(h, "padthai")
	eq(s.customers[1].deadline, 50)
	h, ev = s:serve(1, "mooping", 7)
	eq(ev.type, "served")
	eq(h, nil)
	assert(s.coins >= Config.Recipes.mooping.price)
end)
test("ผี: น้ำแดง = พอใจ, อาหาร = โดนหลอก, ปล่อยรอ = โดนหลอก", function()
	local s = shiftWith("tani")
	local _, ev = s:serve(1, "redsoda", 6)
	eq(ev.type, "appease")
	eq(s.appeased.tani, 1)
	s = shiftWith("pret")
	_, ev = s:serve(1, "mooping", 6)
	eq(ev.type, "haunt")
	eq(s.hearts, Config.MaxHearts - 1)
	s = shiftWith("kid")
	eq(s:step(56)[1].type, "haunt")
	s = shiftWith(nil)
	eq(s:step(56)[1].type, "timeout")
end)
test("คนธรรมดาได้น้ำแดง = งง ไม่เสียของ", function()
	local s = shiftWith(nil)
	local h, ev = s:serve(1, "redsoda", 6)
	eq(ev.type, "confused")
	eq(h, "redsoda")
end)
test("ข้อความ 2 ภาษาครบทุก key", function()
	for k in Strings.tables.en do
		assert(Strings.tables.th[k], "ไทยขาด " .. k)
	end
	for k in Strings.tables.th do
		assert(Strings.tables.en[k], "อังกฤษขาด " .. k)
	end
end)

-- ===== บอทเล่นด้วย Guide เพื่อเช็กสมดุล =====
local function sim(night, players, seed, step, up)
	local s = Shift.new({ night = night, players = players, now = 0, random = lcg(seed), patienceMul = 1 + up * 0.07, tipsMul = 1 + up * 0.06 })
	local sts = {}
	for _, d in { { "wok1", "wok" }, { "grill1", "grill" }, { "grill2", "grill" }, { "mortar1", "mortar" }, { "drink1", "drink" }, { "plate1", "plate" } } do
		table.insert(sts, Kitchen.new(d[1], d[2]))
	end
	local bots = {}
	for i = 1, players do
		bots[i] = { free = i * 0.7 }
	end
	local t = 0
	while not s.over do
		t += 0.1
		s:step(t)
		for _, st in sts do
			Kitchen.refresh(st, t)
		end
		for _, b in bots do
			if t >= b.free then
				local orders = {}
				for _, c in s.customers do
					if t >= c.arriveAt then
						table.insert(orders, { slot = c.slot, recipe = c.recipe, ghost = c.ghost ~= nil, deadline = c.deadline })
					end
				end
				local target = Guide.next(b.held, orders, sts)
				if target then
					local kind, id = string.match(target, "^(%a+)_?(.*)$")
					if kind == "Ingredient" then
						b.held = id
					elseif kind == "Station" then
						for _, st in sts do
							if st.id == id then
								b.held = Kitchen.interact(st, b.held, t, 1 + up * 0.08)
							end
						end
					elseif kind == "Slot" then
						b.held = s:serve(tonumber(id), b.held, t)
					elseif kind == "Trash" then
						b.held = nil
					elseif kind == "Soda" then
						b.held = "redsoda"
						b.free = t + step * 1.6
						continue
					end
					b.free = t + step
				else
					b.free = t + 0.3
				end
			end
		end
	end
	return s
end
print("สมดุล (บอท): คืน/คน  ชนะ%  ดาวเฉลี่ย  เงินเฉลี่ย/เป้า  หัวใจเหลือ")
local report = {}
for _, players in { 1, 2, 4 } do
	for _, night in { 1, 2, 3, 5, 8 } do
		for _, sp in { { "คล่อง", 1.6 }, { "มือใหม่", 2.8 } } do
			local win, stars, coins, hearts, q = 0, 0, 0, 0, 0
			for seed = 1, 30 do
				local s = sim(night, players, seed * 77 + 1, sp[2], math.min(5, night // 2))
				local st = s:stars()
				win += st > 0 and 1 or 0
				stars += st
				coins += s.coins
				hearts += s.hearts
				q = s.quota
			end
			report[`{players}-{night}-{sp[1]}`] = win / 30
			print(string.format("  คืน %d / %d คน %s  %3d%%  %.1f  %d/%d  %.1f", night, players, sp[1], win / 0.3, stars / 30, coins / 30, q, hearts / 30))
		end
	end
end
test("สมดุล: คืนแรกเล่นคนเดียวผ่านได้ แม้มือใหม่", function()
	assert(report["1-1-มือใหม่"] >= 0.8, "ยากไป " .. report["1-1-มือใหม่"])
	assert(report["1-3-คล่อง"] >= 0.7, "คืน 3 ยากไป " .. report["1-3-คล่อง"])
end)

print(`\n{pass} ผ่าน, {fail} ไม่ผ่าน`)
process.exit(fail > 0 and 1 or 0)
