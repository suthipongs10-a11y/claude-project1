--!nonstrict
-- จัดวางทุกอย่างเป็นย่านตลาดนัดเที่ยงคืน (เมืองที่ 1: ไทย)
local Kit = require("../src/shared/Kit")
local Truck = require("./Truck")
local Market = require("./Market")
local Town = require("./Town")

return function()
	local function folder(name, parent)
		local f = Instance.new("Folder")
		f.Name = name
		f.Parent = parent
		return f
	end
	local map = folder("Map", nil)
	-- ส่วนที่ต้องอยู่ตลอดแม้เปิด StreamingEnabled
	local function persistent(name)
		local m: any = Instance.new("Model")
		m.Name = name
		m.ModelStreamingMode = Enum.ModelStreamingMode.Persistent
		m.Parent = map
		return m
	end
	local interact, shop = persistent("Interact"), persistent("Shop")
	local market, town, nature = folder("Market", map), folder("Town", map), folder("Nature", map)

	Town.ground(town)
	Truck.truck(shop, CFrame.new(0, 0, -15.5))
	Truck.kitchen(shop, interact, CFrame.new())

	-- ศาลพระภูมิ: หยิบน้ำแดงไปเสิร์ฟผี
	local shrine = CFrame.new(30, 0, 2) * CFrame.Angles(0, math.rad(-35), 0)
	Market.spiritHouse(shop, shrine)
	Truck.anchorPart(interact, "Soda", (shrine * CFrame.new(0, 3.8, 2.8)).Position, { Kind = "soda", Label = "Spirit house", Range = 7 }, "Take red soda")

	-- แผงฝั่งตรงข้าม (หันเข้าหารถ)
	local far = {
		{ "clothes", "กางเกงช้าง ELEPHANT PANTS", "8a4fbf", "ffe27a" },
		{ "drinks", "น้ำผลไม้ปั่น SMOOTHIE", "ff7ab0", "fff3d6" },
		{ "skewers", "ลูกชิ้นทอด MEATBALLS", "d8402f", "ffe27a" },
		{ "fruit", "ผลไม้สด FRUITS", "3f9a4b", "fff3d6" },
		{ "lantern", "โคมไฟ LANTERNS", "2a5a9c", "ffcf6b" },
		{ "seafood", "ซีฟู้ดเผา SEAFOOD", "1f8a8c", "fff3d6" },
		{ "toys", "ตุ๊กตา TOYS", "e0559a", "c9f4ff" },
		{ "dessert", "ของหวาน DESSERTS", "e37b34", "fff3d6" },
		{ "flowers", "พวงมาลัย FLOWERS", "2f7f56", "ffd0e4" },
	}
	for i, s in far do
		Market.stall(market, s[1], s[2], CFrame.new(-72 + (i - 1) * 18, 0, 46) * CFrame.Angles(0, math.pi, 0), s[3], s[4], i * 13)
	end
	-- แผงข้างรถ
	Market.stall(market, "lantern", "โคมลอย SKY LANTERNS", CFrame.new(60, 0, 4), "c0392b", "ffe27a", 201)
	Market.stall(market, "dessert", "ขนมไทย THAI SWEETS", CFrame.new(78, 0, 4), "2a9c9d", "fff3d6", 202)
	Market.stall(market, "fruit", "ทุเรียน DURIAN", CFrame.new(-66, 0, 4), "e3a52e", "fff3d6", 203)
	Market.stall(market, "flowers", "ดอกไม้ BLOSSOMS", CFrame.new(-84, 0, 4), "b0508a", "ffe9f2", 204)

	-- ลานกินข้าว
	for i = 0, 3 do
		Market.table(market, CFrame.new(-34 - (i % 2) * 11, 0.08, -2 + (i // 2) * 10) * CFrame.Angles(0, math.rad(i * 9 - 12), 0), 40 + i)
	end
	for _, x in { -92, 92 } do
		Market.gate(market, CFrame.new(x, 0, 32))
	end

	-- ราวไฟพาดข้ามถนน
	local wires = Kit.group(market, "StreetLights")
	for i = 0, 8 do
		local x = -80 + i * 20
		if i ~= 4 then
			local pts = wires:wire(Vector3.new(x, 16, 13.5), Vector3.new(x + 6, 16, 52), 2.2, 16, 0.08)
			for k = 2, #pts - 1 do
				local p = pts[k]
				wires:cyl(0.16, 0.2, p.X, p.Y - 0.12, p.Z, "2a2a2e")
				local b = wires:ball(0.42, p.X, p.Y - 0.4, p.Z, ({ "ffd58a", "ff8f7a", "8fe9ff", "ffe27a" })[k % 4 + 1], "Neon")
				if k == 9 then
					Kit.light(b, "ffc477", 24, 1.2)
				end
			end
			for _, e in { { x, 13.5 }, { x + 6, 52 } } do
				wires:cyl(0.4, 16, e[1], 8, e[2], "6f4524", "Wood", { c = true })
			end
		end
	end

	-- ตึกแถวหลังแผง
	local paint = { "d9a06b", "7fb0a8", "e0b7a0", "c9a3c4", "a8b88a", "d8c08a", "8fa8c9", "d98f7f", "b7c7a8", "caa27a", "9fb5c4", "dba9b0" }
	local signs = {
		"โรงแรม HOTEL",
		"ร้านทอง GOLD",
		"ข้าวมันไก่",
		"กาแฟโบราณ",
		"ยาไทย HERBS",
		"KARAOKE คาราโอเกะ",
		"นวดไทย MASSAGE",
		"ก๋วยเตี๋ยวเรือ",
		"ตัดผม BARBER",
		"ร้านหนังสือ BOOKS",
		"ซักรีด LAUNDRY",
		"เกมส์ ARCADE",
	}
	for i = 1, 12 do
		Town.shophouse(town, -93 + (i - 1) * 17, 60, 180, i * 17, paint[i], signs[i])
	end
	for i = 0, 5 do
		Town.pole(town, -90 + i * 36, 54.6)
		if i < 5 then
			Town.cables(town, -90 + i * 36, -54 + i * 36, 54.6)
		end
	end
	Town.tuktuk(town, CFrame.new(-100, 0.1, 24) * CFrame.Angles(0, math.rad(70), 0), "2a6fd6", "ffd23d")
	Town.tuktuk(town, CFrame.new(44, 0.1, 18) * CFrame.Angles(0, math.rad(-100), 0), "2f9a4b", "ffd23d")
	Town.motorbike(town, CFrame.new(-54, 0.1, 17) * CFrame.Angles(0, math.rad(28), 0), "d8402f")
	Town.motorbike(town, CFrame.new(-58.5, 0.1, 17.4) * CFrame.Angles(0, math.rad(24), 0), "3b77c9")
	Town.motorbike(town, CFrame.new(84, 0.1, 17) * CFrame.Angles(0, math.rad(-20), 0), "f0b941")

	-- วัด + สระบัว + ต้นไม้
	Town.temple(nature, CFrame.new(-14, 0, -92))
	Town.pond(nature, CFrame.new(52, 0, -48))
	local r = Kit.rng(99)
	for i, p in { { -24, -26, 17 }, { 25, -27, 19 }, { 40, -22, 15 }, { -48, -20, 18 }, { 74, -30, 20 }, { -74, -26, 17 }, { 88, -12, 16 }, { -98, -8, 18 }, { 34, -70, 18 }, { -64, -64, 20 } } do
		Town.palm(nature, p[1], p[2], p[3], i * 7)
	end
	for i, p in { { 20, -34 }, { -26, -40 }, { -58, -36 }, { 80, -52 }, { 42, -14 }, { -92, -22 } } do
		Town.banana(nature, p[1], p[2], i * 11)
	end
	for i, p in
		{
			{ -62, -50, "ff9ac6" },
			{ -84, -48, false },
			{ 78, -74, "ffd84a" },
			{ 98, -40, false },
			{ -104, -34, "ff9ac6" },
			{ 14, -56, "fffdf2" },
			{ -98, -80, false },
			{ 104, -84, false },
			{ 60, -92, false },
		}
	do
		Town.tree(nature, p[1], p[2], i * 19, p[3] or nil)
	end
	for i = 1, 26 do
		Town.bush(nature, r.range(-100, 100), r.range(-72, -26), i * 23)
	end
	Town.cat(nature, CFrame.new(-21.5, 0.1, 9) * CFrame.Angles(0, 1, 0), "f2a04a", "fff3d6", true)
	Town.cat(nature, CFrame.new(34.5, 0.1, 6.5) * CFrame.Angles(0, -0.6, 0), "2a2a30", "44444c", false)
	Town.cat(nature, CFrame.new(-39, 0.1, 9.6) * CFrame.Angles(0, 2.4, 0), "d9d4cc", "7d7670", false)
	Town.cat(nature, CFrame.new(64, 0.1, 9.4) * CFrame.Angles(0, 0.4, 0), "fffdf2", "f2a04a", true)

	-- กำแพงใสกันตกแมพ + จุดเกิด
	local bounds = Kit.group(map, "Bounds")
	for _, b in { { 2, 40, 190, -112, -20 }, { 2, 40, 190, 112, -20 }, { 230, 40, 2, 0, 56 }, { 230, 40, 2, 0, -112 } } do
		local w = bounds:box(b[1], b[2], b[3], b[4], 20, b[5], "ffffff", nil, { c = true, t = 1, shadow = false })
		w.CanQuery = false
	end
	for i, x in { -6, -2, 2, 6 } do
		local sp: any = Instance.new("SpawnLocation")
		sp.Name = "Spawn" .. i
		sp.Size = Vector3.new(3, 0.2, 3)
		sp.CFrame = CFrame.new(x, 0.72, 7) * CFrame.Angles(0, math.pi, 0)
		sp.Transparency = 1
		sp.Anchored = true
		sp.CanCollide = false
		sp.Neutral = true
		sp.Duration = 0
		sp.Parent = map
	end
	return map
end
