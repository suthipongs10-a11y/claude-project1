--!nonstrict
-- รถขายอาหาร + ครัวหน้ารถ (ลานไม้) ด้านหน้าคือ +Z
local Kit = require("../src/shared/Kit")
local Food = require("../src/shared/FoodModels")
local T = {}

local TEAL, TEAL_D, CREAM, GOLD, RED = "1f8a8c", "14595f", "f7ecd2", "f0b941", "d8402f"
local DARK, STEEL, WOOD, WOOD_D = "23252b", "b9bec6", "a8703d", "6f4524"

local function wheel(g, x, z, side)
	local w = g:sub("Wheel", x, 1.75, z)
	w:cyl(3.5, 1.2, 0, 0, 0, "1a1a1d", "Slate", { axis = "z", shadow = true })
	for i = 0, 15 do -- ดอกยาง
		local a = math.rad(i * 22.5)
		w:box(0.32, 0.12, 1.24, math.cos(a) * 1.76, math.sin(a) * 1.76, 0, "121214", "Slate", { r = { 0, 0, i * 22.5 + 90 } })
	end
	w:cyl(2.5, 0.1, 0, 0, side * 0.6, "f3efe2", nil, { axis = "z" })
	w:cyl(2.2, 0.16, 0, 0, side * 0.62, "c8ccd3", "Metal", { axis = "z", ref = 0.25 })
	w:cyl(1.7, 0.1, 0, 0, side * 0.7, "7b8089", "Metal", { axis = "z" })
	for i = 0, 5 do
		local a = math.rad(i * 60)
		w:box(0.34, 1, 0.12, math.cos(a) * 0.55, math.sin(a) * 0.55, side * 0.74, "d9dde3", "Metal", { r = { 0, 0, i * 60 + 90 }, ref = 0.2 })
		w:cyl(0.16, 0.16, math.cos(a + 0.5) * 0.4, math.sin(a + 0.5) * 0.4, side * 0.8, "8a8f98", "Metal", { axis = "z" })
	end
	w:cyl(0.6, 0.24, 0, 0, side * 0.8, GOLD, "Metal", { axis = "z", ref = 0.25 })
end

function T.truck(parent, origin)
	local g = Kit.group(parent, "FoodTruck", origin)
	-- โครงล่าง
	g:box(34, 0.7, 7.4, 1, 1.75, 0, DARK, "Metal", { c = true })
	g:box(25, 0.5, 9.8, -3.2, 2.3, 0, "2f3238", "DiamondPlate", { c = true })
	for _, z in { -3.9, 3.9 } do
		for _, x in { -11, -6.8, 13.2 } do
			wheel(g, x, z, z > 0 and 1 or -1)
			-- ซุ้มล้อ
			for i = 0, 8 do
				local a = math.rad(i * 22.5)
				g:box(0.95, 0.24, 1.7, x + math.cos(a) * 2.15, 1.75 + math.sin(a) * 2.15, z * 1.03, TEAL_D, nil, { r = { 0, 0, i * 22.5 + 90 } })
			end
		end
	end
	-- ตัวตู้: ผนังหลัง/ข้าง หน้าต่างเปิดด้านหน้า
	g:box(25, 9.4, 0.5, -3.2, 7.2, -4.75, TEAL, nil, { c = true })
	g:box(0.5, 9.4, 9.5, -15.6, 7.2, 0, TEAL, nil, { c = true })
	g:box(0.5, 9.4, 9.5, 9.2, 7.2, 0, TEAL, nil, { c = true })
	g:box(25, 2.4, 0.5, -3.2, 3.7, 4.75, TEAL, nil, { c = true })
	g:box(25, 1.5, 0.5, -3.2, 11.15, 4.75, TEAL, nil, { c = true })
	g:box(1.5, 5.6, 0.5, -14.95, 7.6, 4.75, TEAL, nil, { c = true })
	g:box(1.5, 5.6, 0.5, 8.55, 7.6, 4.75, TEAL, nil, { c = true })
	-- แถบครีม/ทอง คาดรอบคัน
	for _, z in { -5.03, 5.03 } do
		g:box(25.1, 0.9, 0.08, -3.2, 3.4, z, CREAM)
		g:box(25.1, 0.14, 0.12, -3.2, 3.92, z, GOLD, "Metal", { ref = 0.15 })
		g:box(25.1, 0.14, 0.12, -3.2, 2.9, z, GOLD, "Metal", { ref = 0.15 })
	end
	g:box(0.08, 0.9, 9.6, -15.88, 3.4, 0, CREAM)
	-- มุมมน + เส้นโครเมียม
	for _, x in { -15.6, 9.2 } do
		for _, z in { -4.75, 4.75 } do
			g:cyl(0.8, 9.4, x, 7.2, z, TEAL_D, nil, { shadow = true })
		end
	end
	-- หลังคา
	g:box(25.6, 0.5, 10.3, -3.2, 12.1, 0, CREAM, nil, { c = true })
	for _, z in { -5.1, 5.1 } do
		g:cyl(0.55, 25.6, -3.2, 12.1, z, GOLD, "Metal", { axis = "x", ref = 0.15 })
	end
	for i = 0, 11 do
		g:box(0.22, 0.14, 9.8, -14.6 + i * 2.1, 12.4, 0, "e2d4b2")
	end
	-- ข้างใน
	g:box(24.4, 0.2, 9, -3.2, 4.25, 0, "9aa0a8", "DiamondPlate", { c = true })
	g:box(24.4, 8.8, 0.1, -3.2, 7.1, -4.45, "e9e5da", "SmoothPlastic")
	for i = 0, 11 do
		for j = 0, 3 do
			g:box(1.92, 0.92, 0.06, -14.3 + i * 2, 4.6 + j, -4.37, (i + j) % 2 == 0 and "dff0ee" or "bfe0dd", "SmoothPlastic", { ref = 0.06 })
		end
	end
	-- ชั้นวางข้างใน + ขวดโหล
	local rng = Kit.rng(77)
	for j = 0, 1 do
		local y = 8.7 + j * 1.55
		g:box(22, 0.16, 1.3, -3.2, y, -3.7, WOOD, "Wood")
		for i = 0, 20 do
			local x = -13.4 + i * 1.02
			local c = rng.pick({ "d8402f", "f0b941", "5a9e4b", "e8e1cf", "7a4a2a", "e37b34" })
			local h = rng.range(0.55, 0.95)
			if i % 3 == 0 then
				g:cyl(0.62, h, x, y + 0.08 + h / 2, -3.7, c, "SmoothPlastic")
				g:cyl(0.68, 0.14, x, y + 0.12 + h, -3.7, "dcdfe4", "Metal")
				g:cyl(0.64, h * 0.4, x, y + 0.08 + h / 2, -3.7, CREAM)
			else
				g:cyl(0.36, h, x, y + 0.08 + h / 2, -3.7, c, "Glass", { t = 0.15 })
				g:cyl(0.15, 0.32, x, y + 0.2 + h, -3.7, c, "Glass", { t = 0.15 })
				g:cyl(0.18, 0.1, x, y + 0.38 + h, -3.7, GOLD)
			end
		end
	end
	for i = 0, 3 do -- ไฟเพดานในรถ
		local tube = g:box(4, 0.16, 0.4, -12 + i * 6, 11.7, 0, "fff1cf", "Neon")
		Kit.light(tube, "ffdf9e", 15, 1.1)
	end
	-- ตู้เย็น
	g:box(2.6, 6, 2.2, 7.4, 5.7, -3.2, "d7dbe0", "Metal", { ref = 0.12 })
	g:box(0.1, 5.6, 0.12, 6.1, 5.7, -2, "8c929b", "Metal")
	g:box(2.4, 0.08, 0.1, 7.4, 6.6, -2.06, "8c929b")
	-- ขอบหน้าต่าง + เคาน์เตอร์ยื่น
	for _, y in { 4.95, 10.4 } do
		g:box(22.2, 0.24, 0.8, -3.2, y, 4.8, GOLD, "Metal", { ref = 0.15 })
	end
	for _, x in { -14.25, 7.85 } do
		g:box(0.24, 5.6, 0.8, x, 7.7, 4.8, GOLD, "Metal", { ref = 0.15 })
	end
	-- แยกกลุ่ม Awning ไว้ เพราะไคลเอนต์จะซ่อนเมื่อกล้องเข้ามาใต้กันสาด
	local aw = g:sub("Awning", 0, 0, 0)
	-- ฝาเปิด (บานพับ) กับโช้ค
	aw:box(22, 0.28, 5.6, -3.2, 11.6, 7.3, TEAL_D, nil, { r = { -10, 0, 0 }, shadow = true })
	for _, x in { -13.4, 7 } do
		aw:rod(Vector3.new(x, 9, 5), Vector3.new(x, 11.3, 8.6), 0.2, STEEL, "Metal")
		aw:rod(Vector3.new(x, 9, 5), Vector3.new(x, 10.2, 6.8), 0.34, DARK, "Metal")
	end
	-- กันสาดผ้าลายทาง ชายระบาย
	for i = 0, 21 do
		local c = i % 2 == 0 and RED or CREAM
		local x = -13.7 + i * 1
		aw:box(1, 0.14, 4.6, x, 11.05, 11.9, c, "Fabric", { r = { 16, 0, 0 } })
		aw:box(1, 0.8, 0.1, x, 10.02, 14.1, c, "Fabric")
		aw:cyl(1, 0.1, x, 9.62, 14.1, c, "Fabric", { axis = "z" })
	end
	-- หลอดไฟกลมเรียงใต้กันสาด
	for i = 0, 10 do
		local b = aw:ball(0.42, -13.2 + i * 2, 10.1, 13.6, "ffe2a0", "Neon")
		if i % 2 == 0 then
			Kit.light(b, "ffc870", 16, 1.3)
		end
	end
	-- ป้ายนีออนบนหลังคา
	local s = g:sub("RoofSign", -3.2, 12.4, 3.2)
	for _, x in { -7.6, -2.5, 2.5, 7.6 } do
		s:rod(Vector3.new(x, 0, 0), Vector3.new(x, 1.4, 0), 0.24, STEEL, "Metal")
		s:rod(Vector3.new(x, 0, -2.6), Vector3.new(x, 3, 0), 0.16, STEEL, "Metal")
	end
	s:box(19, 4.1, 0.6, 0, 3.4, 0, "191b2e", nil, { shadow = true })
	s:box(19.5, 0.3, 0.8, 0, 5.5, 0, GOLD, "Metal", { ref = 0.2 })
	s:box(19.5, 0.3, 0.8, 0, 1.3, 0, GOLD, "Metal", { ref = 0.2 })
	for _, x in { -9.6, 9.6 } do
		s:box(0.3, 4.4, 0.8, x, 3.4, 0, GOLD, "Metal", { ref = 0.2 })
	end
	local face = s:box(14, 2.6, 0.1, 1.9, 3.9, 0.34, "191b2e")
	Kit.text(face, "Back", "MIDNIGHT", "7dfcff", { glow = true, font = "LuckiestGuy", stroke = "0b7f93" })
	local face2 = s:box(14, 1.2, 0.1, 1.9, 2.15, 0.34, "191b2e")
	Kit.text(face2, "Back", "FOOD TRUCK  ·  ครัวเที่ยงคืน", "ffd36b", { glow = true })
	-- พระจันทร์เสี้ยวนีออน
	s:cyl(3, 0.12, -7.2, 3.4, 0.34, "ffe27a", "Neon", { axis = "z", name = "Moon" })
	s:cyl(2.5, 0.14, -6.55, 3.75, 0.36, "191b2e", nil, { axis = "z" })
	for _, p in { { -5.8, 4.5, 0.34 }, { -6.1, 2.7, 0.24 }, { -5.3, 3.5, 0.2 } } do
		s:box(p[3], p[3], 0.1, p[1], p[2], 0.45, "fff6c9", "Neon", { r = { 0, 0, 45 } })
	end
	Kit.light(face, "6fe9ff", 26, 1.6, "SurfaceLight", { Face = Enum.NormalId.Back, Angle = 130 })
	for i = 0, 18 do -- หลอดรอบป้าย
		s:ball(0.3, -9 + i, 5.5, 0.45, i % 2 == 0 and "ffd36b" or "ff7a5c", "Neon")
		s:ball(0.3, -9 + i, 1.3, 0.45, i % 2 == 0 and "ff7a5c" or "ffd36b", "Neon")
	end
	-- ของบนหลังคา: ปล่องควัน พัดลม ลัง ยางอะไหล่
	g:cyl(1.3, 2.6, 6, 13.6, -2.4, STEEL, "Metal", { ref = 0.15, shadow = true })
	g:cyl(1.9, 0.3, 6, 15.1, -2.4, "8c929b", "Metal")
	local cap = g:cyl(1.5, 0.3, 6, 15.4, -2.4, STEEL, "Metal")
	Kit.particles(cap, "smoke")
	g:box(3, 1, 2.6, 1, 12.85, -2.6, "d5d9de", "Metal")
	g:cyl(2, 0.1, 1, 13.4, -2.6, DARK, "Metal")
	for i = 0, 3 do
		g:box(1.8, 0.06, 0.3, 1, 13.48, -2.6, STEEL, "Metal", { r = { 0, i * 45, 0 } })
	end
	for i = 0, 2 do
		local c = g:sub("Crate", -13 + i * 3.1, 13, -2.6, i * 9)
		c:box(2.5, 1.3, 2, 0, 0, 0, i == 1 and "d8402f" or "3b77c9", nil)
		for k = -1, 1 do
			c:box(2.56, 0.16, 2.06, 0, k * 0.42, 0, i == 1 and "a92c1e" or "2b5a9c")
		end
	end
	-- หัวรถ
	local c = g:sub("Cab", 13.6, 0, 0)
	c:box(8.4, 3.9, 9, 0, 4.1, 0, TEAL, nil, { c = true })
	c:box(8.5, 0.7, 9.1, 0, 3.1, 0, CREAM)
	c:box(8.52, 0.12, 9.14, 0, 3.5, 0, GOLD, "Metal", { ref = 0.15 })
	c:box(6, 0.5, 8.8, -1.1, 10.3, 0, CREAM, nil, { c = true })
	c:box(0.5, 4, 8.8, -3.9, 8.2, 0, TEAL, nil, { c = true })
	c:box(0.24, 4.3, 7.9, 2.9, 8, 0, "a8d8e8", "Glass", { t = 0.35, ref = 0.18, r = { 0, 0, 16 }, c = true })
	for _, z in { -4.2, 4.2 } do
		c:rod(Vector3.new(3.6, 6, z), Vector3.new(2, 10.2, z), 0.5, TEAL_D)
		c:rod(Vector3.new(-1.4, 6, z), Vector3.new(-1.4, 10.2, z), 0.4, TEAL_D)
		c:box(3.8, 3.4, 0.14, 0.4, 8, z, "a8d8e8", "Glass", { t = 0.4, ref = 0.15, c = true })
		-- ขอบประตู มือจับ กระจกข้าง
		c:box(0.08, 3.6, 0.08, -1.7, 4.2, z * 1.075, TEAL_D)
		c:box(0.08, 3.6, 0.08, 3, 4.2, z * 1.075, TEAL_D)
		c:box(0.9, 0.18, 0.2, -1, 5.2, z * 1.09, STEEL, "Metal", { ref = 0.3 })
		c:rod(Vector3.new(3, 6.6, z * 1.05), Vector3.new(3.4, 7, z * 1.32), 0.14, STEEL, "Metal")
		c:box(0.3, 1.6, 1, 3.4, 7.2, z * 1.38, DARK, nil, { shadow = false })
		c:box(0.05, 1.4, 0.84, 3.23, 7.2, z * 1.38, "cfe8f0", "Glass", { ref = 0.4 })
		c:box(2.4, 0.3, 0.9, 0.6, 1.9, z * 1.06, STEEL, "DiamondPlate", { c = true })
	end
	-- กระจังหน้า ไฟหน้า กันชน ทะเบียน
	c:box(1.4, 3.3, 8.6, 4.7, 3.9, 0, TEAL, nil, { c = true })
	c:wedge(8.6, 1.1, 1.5, 4.7, 5.95, 0, TEAL_D, nil, { r = { 0, -90, 0 } })
	c:box(0.16, 1.9, 4.4, 5.45, 4.1, 0, DARK, "Metal")
	for i = 0, 6 do
		c:box(0.2, 0.12, 4.3, 5.54, 3.3 + i * 0.27, 0, "dfe3e8", "Metal", { ref = 0.3 })
	end
	c:cyl(0.95, 0.1, 5.66, 4.2, 0, GOLD, "Metal", { axis = "x", ref = 0.2 })
	c:cyl(0.7, 0.12, 5.7, 4.28, 0.12, TEAL_D, nil, { axis = "x" })
	for _, z in { -3.2, 3.2 } do
		c:cyl(1.7, 0.24, 5.44, 4.2, z, "dfe3e8", "Metal", { axis = "x", ref = 0.3 })
		local h = c:cyl(1.35, 0.26, 5.5, 4.2, z, "fff3cf", "Neon", { axis = "x" })
		Kit.light(h, "ffeec2", 34, 1.8, "SpotLight", { Face = Enum.NormalId.Right, Angle = 60 })
		c:cyl(0.6, 0.2, 5.46, 2.95, z, "ff9b2f", "Neon", { axis = "x" })
	end
	c:box(0.9, 0.9, 9.2, 5.7, 1.9, 0, STEEL, "Metal", { ref = 0.2, c = true })
	local plate = c:box(0.1, 0.8, 2.2, 6.2, 1.95, 0, "ffffff")
	Kit.text(plate, "Right", "กข 2400", "1b1b1b")
	-- ที่ปัดน้ำฝน พวงมาลัย ตุ๊กตาพวงมาลัยดอกไม้
	c:rod(Vector3.new(3.62, 6.1, -0.4), Vector3.new(2.95, 8.4, -2), 0.1, DARK)
	c:rod(Vector3.new(3.62, 6.1, 2.6), Vector3.new(2.95, 8.4, 1), 0.1, DARK)
	c:cyl(1.7, 0.16, 1.5, 6.9, 2.2, DARK, nil, { axis = "x", r = { 0, 0, -20 } })
	for i = 0, 7 do
		local a = i * 0.785
		c:ball(0.24, 2.3, 9 + math.sin(a) * 0.42, math.cos(a) * 0.42, i % 2 == 0 and "fffdf2" or "ffb01f")
	end
	c:rod(Vector3.new(2.3, 8.6, 0), Vector3.new(2.3, 8, 0), 0.12, RED)
	-- ถังแก๊ส ท่อไอเสีย ไฟท้าย บันได
	for i = 0, 1 do
		local z = -1.4 + i * 2.6
		g:cyl(1.9, 2.7, -17.2, 3.9, z, i == 0 and "e2702c" or "3f8f4b", "Metal", { c = true, shadow = true })
		g:egg(1.9, 1, 1.9, -17.2, 5.25, z, i == 0 and "e2702c" or "3f8f4b", "Metal")
		g:cyl(1, 0.4, -17.2, 5.8, z, STEEL, "Metal")
		g:cyl(0.3, 0.4, -17.2, 6.1, z, GOLD, "Metal")
	end
	g:box(2.6, 0.3, 6, -17.1, 2.4, 0, "2f3238", "DiamondPlate", { c = true })
	for _, z in { -4.4, 4.4 } do
		g:box(0.14, 1.1, 0.6, -15.92, 5, z, "ff2f2f", "Neon")
		g:box(0.14, 0.4, 0.6, -15.92, 4.1, z, "ff9b2f", "Neon")
	end
	-- ลายกราฟฟิตี้ด้านหลังรถ (โชว์ฝั่งวัด): ชามก๋วยเตี๋ยว
	local art = g:sub("BackArt", -3.2, 7.4, -5.03, 180)
	art:cyl(6, 0.08, 0, 0, 0, GOLD, nil, { axis = "z" })
	art:cyl(5.5, 0.1, 0, 0, 0.02, "191b2e", nil, { axis = "z" })
	art:box(3.8, 1.2, 0.1, 0, -0.9, 0.08, CREAM)
	art:box(3, 0.5, 0.1, 0, -1.6, 0.08, CREAM)
	for i = 0, 6 do
		art:cyl(0.5, 0.1, -1.5 + i * 0.5, -0.2, 0.08, "ffcf6b", nil, { axis = "z" })
	end
	for i = -1, 1 do
		art:box(0.18, 1.1, 0.08, i * 0.9, 1.1, 0.08, "bfeff2", nil, { r = { 0, 0, i * 12 } })
	end
	return g
end

-- ===== ครัวบนลานไม้ =====
local function cabinet(g, name, x, z, w, d, top)
	local s = g:sub(name, x, 0, z)
	s:box(w, 2.7, d, 0, 1.35, 0, "e8dfc8", "SmoothPlastic", { c = true })
	s:box(w + 0.16, 0.24, d + 0.24, 0, 2.82, 0, top or "c7ccd2", "Metal", { c = true, ref = 0.12 })
	s:box(w + 0.02, 0.24, d + 0.02, 0, 0.12, 0, DARK)
	-- บานตู้สองด้าน
	local n = math.max(1, math.floor(w / 2.2))
	for i = 1, n do
		local cx = -w / 2 + (i - 0.5) * w / n
		for _, side in { -1, 1 } do
			s:box(w / n - 0.3, 1.9, 0.08, cx, 1.42, side * (d / 2 + 0.02), TEAL)
			s:box(w / n - 0.7, 1.5, 0.08, cx, 1.42, side * (d / 2 + 0.05), "2a9c9d")
			s:cyl(0.12, 0.7, cx + w / n / 2 - 0.4, 1.8, side * (d / 2 + 0.14), GOLD, "Metal")
		end
	end
	return s
end

local function anchorPart(folder, name, pos, attrs, prompt)
	local p: any = Instance.new("Part")
	p.Name = name
	p.Size = Vector3.new(1, 1, 1)
	p.CFrame = CFrame.new(pos)
	p.Transparency = 1
	p.Anchored = true
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.CastShadow = false
	for k, v in attrs do
		p:SetAttribute(k, v)
	end
	local pr: any = Instance.new("ProximityPrompt")
	pr.ActionText = prompt
	pr.ObjectText = attrs.Label or ""
	pr.RequiresLineOfSight = false
	pr.MaxActivationDistance = attrs.Range or 6
	pr.HoldDuration = 0
	pr.Parent = p
	p.Parent = folder
	return p
end
T.anchorPart = anchorPart

T.ingredients = { "noodles", "shrimp", "egg", "pork", "tea", "milk", "papaya", "chili", "mango", "rice" }
T.stations = {
	{ id = "wok1", type = "wok", x = -14 },
	{ id = "grill1", type = "grill", x = -9.4 },
	{ id = "grill2", type = "grill", x = -2.3 },
	{ id = "mortar1", type = "mortar", x = 2.3 },
	{ id = "drink1", type = "drink", x = 9.4 },
	{ id = "plate1", type = "plate", x = 14 },
}
T.slots = { -11, -5.5, 0, 5.5, 11 }

local gear = {}
function gear.wok(s)
	s:box(3.4, 0.5, 2.5, 0, 3.15, 0, DARK, "Metal")
	for i = 0, 7 do -- เตาไฟฟู่
		local a = i * 0.785
		local f = s:egg(0.26, 0.6, 0.26, math.cos(a) * 0.55, 3.6, math.sin(a) * 0.55, i % 2 == 0 and "4fc3ff" or "ff9a3d", "Neon", { t = 0.15 })
		if i == 0 then
			Kit.light(f, "ff8f3d", 9, 1.6)
		end
	end
	for i = 0, 3 do
		s:box(0.16, 0.7, 0.4, math.cos(i * 1.57 + 0.78) * 1.05, 3.6, math.sin(i * 1.57 + 0.78) * 1.05, "3a3d44", "Metal", { r = { 0, -i * 90 - 45, 0 } })
	end
	s:egg(2.7, 1.3, 2.7, 0, 4.1, 0, "2a2c31", "Metal")
	s:cyl(2.72, 0.16, 0, 4.28, 0, "44484f", "Metal", { ref = 0.1 })
	s:cyl(2.45, 0.1, 0, 4.34, 0, "1c1d20", "Metal")
	s:cyl(0.26, 1.5, 1.9, 4.5, 0, WOOD_D, "Wood", { axis = "x", r = { 0, 0, 12 } })
	for i = 0, 2 do
		s:cyl(0.34, 0.12, -1 + i, 3.15, 1.3, RED, nil, { axis = "z" })
	end
	s:cyl(0.12, 1.9, -1.2, 4.75, 0.5, STEEL, "Metal", { r = { 0, 30, 42 } })
	local st = s:box(0.2, 0.1, 0.2, 0, 4.5, 0, DARK, nil, { t = 1 })
	Kit.particles(st, "steam")
end
function gear.grill(s)
	s:box(3.7, 0.9, 2.3, 0, 3.4, 0, "8b3f2a", "Brick", { shadow = true })
	s:box(3.8, 0.14, 2.4, 0, 3.86, 0, DARK, "Metal")
	s:box(3.3, 0.12, 1.9, 0, 3.88, 0, "ff5a1f", "Neon", { name = "Coal" })
	local r = Kit.rng(s.origin.X * 10 + 500)
	for i = 1, 30 do
		s:box(
			r.range(0.25, 0.45),
			0.2,
			r.range(0.25, 0.4),
			r.range(-1.5, 1.5),
			3.95,
			r.range(-0.8, 0.8),
			r.pick({ "2a2322", "3a2d2a", "1d1918", "ff7a2b" }),
			i % 5 == 0 and "Neon" or "Slate",
			{ r = { 0, r.range(0, 90), r.range(-20, 20) } }
		)
	end
	for i = 0, 10 do
		s:cyl(0.07, 2.4, -1.6 + i * 0.32, 4.16, 0, STEEL, "Metal", { axis = "z", ref = 0.15 })
	end
	for _, z in { -1.1, 1.1 } do
		s:cyl(0.1, 3.6, 0, 4.15, z, STEEL, "Metal", { axis = "x" })
	end
	local e = s:box(2.4, 0.1, 1.2, 0, 4.2, 0, DARK, nil, { t = 1 })
	Kit.light(e, "ff7a33", 10, 1.8)
	Kit.particles(e, "smoke", 0.45)
	-- พัดสานเตาถ่าน
	s:egg(1, 0.08, 0.9, 1.55, 4.3, 1.5, "d6b06a", "Wood", { r = { 50, 20, 0 } })
	s:cyl(0.1, 0.8, 1.55, 3.85, 1.85, WOOD_D, "Wood", { r = { 45, 0, 0 } })
end
function gear.mortar(s)
	s:cyl(1.5, 0.3, 0, 3.1, 0, "a4532f", "Slate")
	s:cyl(1.1, 0.5, 0, 3.4, 0, "b5603a", "Slate")
	for i = 0, 6 do
		s:cyl(1.3 + i * 0.13, 0.22, 0, 3.7 + i * 0.2, 0, i % 2 == 0 and "b9653d" or "ad5a34", "Slate")
	end
	s:cyl(2.2, 0.14, 0, 5.08, 0, "8d4325", "Slate")
	s:cyl(1.85, 0.12, 0, 5.12, 0, "5a2a17", "Slate")
	s:cyl(0.42, 2.4, 0.35, 5.7, 0.1, WOOD, "Wood", { r = { 8, 0, -18 } })
	s:egg(0.62, 0.62, 0.62, 0.72, 6.85, 0.26, WOOD, "Wood")
	-- ตะกร้ามะนาว/มะเขือเทศ ขวดน้ำปลา
	s:cyl(1.1, 0.5, -1.5, 3.2, 0.6, "d6b06a", "Wood")
	for i = 0, 6 do
		s:ball(0.4, -1.5 + math.cos(i * 0.9) * 0.3, 3.55 + (i % 2) * 0.16, 0.6 + math.sin(i * 0.9) * 0.3, i % 2 == 0 and "8fd14a" or "e33b2e")
	end
	s:cyl(0.36, 0.9, -1.5, 3.4, -0.7, "7a3b14", "Glass", { t = 0.1 })
	s:cyl(0.15, 0.4, -1.5, 4, -0.7, "7a3b14", "Glass", { t = 0.1 })
	s:cyl(0.2, 0.12, -1.5, 4.24, -0.7, RED)
	s:cyl(0.38, 0.34, -1.5, 3.38, -0.7, "ffe27a")
	local st = s:box(0.2, 0.1, 0.2, 0, 5.2, 0, DARK, nil, { t = 1 })
	st.Name = "Top"
end
function gear.drink(s)
	-- โหลชาไทย/ชาเขียว/นม + ถังน้ำแข็ง
	for i, c in { "ff8a2b", "5fae4a", "fdf6e6" } do
		local x = -1.9 + i * 0.95
		s:cyl(0.8, 0.3, x, 3.1, -0.55, WOOD, "Wood")
		s:cyl(0.72, 1.2, x, 3.85, -0.55, c, "SmoothPlastic")
		s:cyl(0.82, 1.5, x, 4, -0.55, "ffffff", "Glass", { t = 0.7 })
		s:cyl(0.86, 0.16, x, 4.8, -0.55, GOLD, "Metal", { ref = 0.2 })
		s:ball(0.24, x, 4.98, -0.55, GOLD, "Metal")
		s:cyl(0.14, 0.3, x, 3.35, -0.05, STEEL, "Metal", { axis = "z" })
	end
	s:cyl(1.35, 1, 1.4, 3.45, -0.3, "3b9fd6", "Metal")
	s:cyl(1.42, 0.1, 1.4, 3.95, -0.3, "dfe8ee", "Metal")
	for i = 0, 9 do
		s:box(0.32, 0.32, 0.32, 1.4 + math.cos(i * 2.4) * 0.38, 4 + (i % 3) * 0.12, -0.3 + math.sin(i * 2.4) * 0.38, "eafcff", "Ice", { t = 0.3, r = { i * 31, i * 57, 0 } })
	end
	for i = 0, 5 do
		s:cyl(0.42, 0.16, -1.2 + (i // 3) * 0.55, 3 + (i % 3) * 0.17, 0.75, "ffffff", nil, { t = 0.15 })
	end
	for i = 0, 4 do
		s:cyl(0.05, 1, 0.3 + i * 0.06, 3.7, 0.85, ({ "f0466a", "4fc3ff", "ffd84a", "6bd66b", "ffffff" })[i + 1], nil, { r = { i * 4 - 8, 0, i * 4 - 8 } })
	end
	s:cyl(0.5, 0.6, 0.42, 3.24, 0.85, "ffffff", "Glass", { t = 0.5 })
	local st = s:box(0.2, 0.1, 0.2, 0, 4.4, 0.4, DARK, nil, { t = 1 })
	st.Name = "Top"
end
function gear.plate(s)
	s:box(2.2, 0.16, 1.5, -0.5, 3.02, 0.1, "c98f56", "Wood")
	s:box(0.12, 0.5, 0.9, 0.35, 3.13, 0.1, "e6e9ee", "Metal", { r = { 0, 0, 90 }, ref = 0.3 })
	s:cyl(0.18, 0.6, 0.35, 3.15, 0.8, DARK, nil, { axis = "z" })
	for i = 0, 6 do
		s:cyl(1.1, 0.07, 1.35, 3 + i * 0.09, 0.4, i % 2 == 0 and "fbf9f2" or "2f7f86", nil, { ref = 0.05 })
	end
	for i = 0, 3 do -- ใบตอง
		s:box(1.5, 0.05, 0.9, -0.6, 3.13 + i * 0.04, -0.85, i % 2 == 0 and "4c9a3f" or "63b552", nil, { r = { 0, i * 13 - 20, 0 } })
	end
	s:cyl(0.7, 0.9, 1.4, 3.4, -0.7, "fdf6e6")
	s:cyl(0.74, 0.12, 1.4, 3.88, -0.7, "3b77c9")
	local st = s:box(0.2, 0.1, 0.2, 0, 3.5, 0, DARK, nil, { t = 1 })
	st.Name = "Top"
end
T.gear = gear

local INGREDIENT_NAME = {
	noodles = "Noodles",
	shrimp = "Shrimp",
	egg = "Eggs",
	pork = "Pork",
	tea = "Tea",
	milk = "Milk",
	papaya = "Papaya",
	chili = "Chili",
	mango = "Mango",
	rice = "Sticky rice",
}
local STATION_NAME = { wok = "Wok", grill = "Charcoal grill", mortar = "Mortar", drink = "Tea bar", plate = "Plating" }

-- origin = กึ่งกลางลานที่ระดับพื้น; interact = โฟลเดอร์จุดกด
function T.kitchen(parent, interact, origin)
	local g = Kit.group(parent, "Kitchen", origin)
	-- ลานไม้: ไม้กระดานทีละแผ่น + หัวน็อต
	g:box(39, 0.5, 21, 0, 0.25, 2.2, "4a2f1b", "Wood", { c = true })
	local r = Kit.rng(42)
	for i = 0, 25 do
		local x = -18.75 + i * 1.5
		g:box(1.42, 0.12, 21, x, 0.55, 2.2, r.pick({ "9a6a3e", "8c5e35", "a87748", "93633a" }), "WoodPlanks")
		for _, z in { -7.6, 12 } do
			g:cyl(0.14, 0.04, x, 0.62, z, "3a3d44", "Metal")
		end
	end
	for _, z in { -8.3, 12.75 } do
		g:box(39.4, 0.7, 0.3, 0, 0.36, z, WOOD_D, "Wood")
	end
	for _, x in { -19.65, 19.65 } do
		g:box(0.3, 0.7, 21.3, x, 0.36, 2.2, WOOD_D, "Wood")
	end
	local k = g:sub("Counters", 0, 0.6, 0)

	-- แถวลังวัตถุดิบติดตัวรถ
	local back = cabinet(k, "Pantry", 0, -6.6, 33, 2.4, "b98a55")
	for i, id in T.ingredients do
		local x = -14.85 + (i - 1) * 3.3
		local c = back:sub("Crate_" .. id, x, 2.95, 0)
		-- ลังไม้เอียงโชว์ของ
		local cr = c:sub("Box", 0, 0.45, 0, 0, 12)
		cr:box(2.8, 0.12, 2, 0, -0.35, 0, WOOD, "Wood")
		for _, z in { -1, 1 } do
			cr:box(2.8, 0.34, 0.12, 0, -0.1, z, WOOD, "WoodPlanks")
			cr:box(2.8, 0.26, 0.12, 0, 0.26, z, "b77c46", "WoodPlanks")
		end
		for _, xx in { -1.36, 1.36 } do
			cr:box(0.12, 0.74, 2, xx, 0.06, 0, WOOD_D, "Wood")
		end
		for a = 0, 1 do
			for b = 0, 1 do
				local cf = cr.origin * CFrame.new(-0.65 + a * 1.3, -0.22, -0.45 + b * 0.9) * CFrame.Angles(0, (a + b) * 1.3, 0)
				local m = Food.build(id, cf, true, 0.95)
				if m then
					m.Parent = cr.model
				end
			end
		end
		-- ป้ายชอล์ก
		local tag = c:box(2, 0.62, 0.1, 0, -0.42, 1.36, "22302c", "SmoothPlastic")
		c:box(2.12, 0.74, 0.06, 0, -0.42, 1.32, WOOD_D, "Wood")
		Kit.text(tag, "Back", INGREDIENT_NAME[id], "fff6dc", { font = "PatrickHand" })
		local w = (back.origin * CFrame.new(x, 3.6, 0.9)).Position
		anchorPart(interact, "Ingredient_" .. id, w, { Kind = "ingredient", Id = id, Label = INGREDIENT_NAME[id], Range = 5 }, "Take")
	end

	-- เกาะกลาง: สถานีปรุง
	for _, st in T.stations do
		local s = cabinet(k, "Station_" .. st.id, st.x, 1.4, 4.2, 3)
		gear[st.type](s)
		local w = (s.origin * CFrame.new(0, 4.4, 0)).Position
		anchorPart(interact, "Station_" .. st.id, w, { Kind = "station", Id = st.id, Type = st.type, Label = STATION_NAME[st.type], Range = 6.5 }, "Use")
	end

	-- เคาน์เตอร์เสิร์ฟ
	local front = cabinet(k, "ServingCounter", 0, 10.6, 31, 2.2, "c98f56")
	for i, x in T.slots do
		-- ถาดรอง + กระดิ่ง + กระบอกตะเกียบ + พวงพริก
		front:box(2.6, 0.08, 1.4, x, 2.99, 0, "8c5a2e", "Wood")
		front:cyl(0.42, 0.7, x + 1.8, 3.3, 0.45, ({ "d8402f", "3b77c9", "5a9e4b", "f0b941", "8a4fbf" })[i])
		for c = 0, 4 do
			front:cyl(0.05, 1, x + 1.8 + math.cos(c * 1.25) * 0.1, 3.7, 0.45 + math.sin(c * 1.25) * 0.1, "e4bf85", "Wood", { r = { math.cos(c) * 8, 0, math.sin(c) * 8 } })
		end
		for c = 0, 3 do
			front:cyl(0.36, 0.4, x - 2.1 + (c % 2) * 0.4, 3.15, 0.2 + (c // 2) * 0.4, ({ "a3260f", "e8e1cf", "c98d4b", "7a3b14" })[c + 1])
			front:cyl(0.38, 0.06, x - 2.1 + (c % 2) * 0.4, 3.37, 0.2 + (c // 2) * 0.4, "e6e9ee", "Metal", { ref = 0.2 })
		end
		local num = front:cyl(1.1, 0.08, x, 1.5, 1.24, GOLD, "Metal", { axis = "z" })
		num.Name = "SlotBadge"
		local tag = front:box(0.8, 0.8, 0.06, x, 1.5, 1.27, GOLD, nil, {})
		Kit.text(tag, "Back", tostring(i), "191b2e", { font = "LuckiestGuy" })
		-- ม้านั่งสตูลแดงฝั่งลูกค้า
		local w = (front.origin * CFrame.new(x, 3.6, -0.6)).Position
		anchorPart(interact, "Slot_" .. i, w, { Kind = "slot", Id = i, Label = "Customer " .. i, Range = 5.5 }, "Serve")
	end
	-- กระดิ่งเปิดร้าน
	front:cyl(0.9, 0.12, 14.4, 2.98, 0, WOOD_D, "Wood")
	front:egg(0.9, 0.9, 0.9, 14.4, 3.2, 0, GOLD, "Metal", { ref = 0.3 })
	front:cyl(0.12, 0.3, 14.4, 3.75, 0, GOLD, "Metal")
	anchorPart(interact, "Bell", (front.origin * CFrame.new(14.4, 3.7, -0.4)).Position, { Kind = "bell", Label = "Bell", Range = 7 }, "Open the shop")

	-- ถังขยะ
	local tr = k:sub("Trash", -17.4, 0, 6.6)
	tr:cyl(1.9, 2.4, 0, 1.2, 0, "4b6b52", "Metal", { c = true, shadow = true })
	for i = 0, 2 do
		tr:cyl(2, 0.12, 0, 0.4 + i * 0.8, 0, "3a5540", "Metal")
	end
	tr:cyl(2.1, 0.2, 0, 2.5, 0, "2f4635", "Metal")
	tr:cyl(1.5, 0.22, 0, 2.52, 0, "151817")
	tr:egg(1.4, 0.7, 1.3, 0, 2.5, 0, "202326", "Fabric")
	anchorPart(interact, "Trash", (tr.origin * CFrame.new(0, 3, 0)).Position, { Kind = "trash", Label = "Trash", Range = 6 }, "Throw away")

	-- เสาไฟราวพาดเหนือครัว
	local posts = {}
	for _, x in { -19, 19 } do
		for _, z in { -7.4, 12.2 } do
			g:cyl(0.42, 13.5, x, 6.9, z, WOOD_D, "Wood", { c = true, shadow = true })
			g:cyl(0.8, 0.5, x, 0.85, z, "3a3d44", "Metal")
			g:ball(0.65, x, 13.8, z, GOLD, "Metal")
			table.insert(posts, Vector3.new(x, 13.4, z))
		end
	end
	local bulbs = { "ffd58a", "ffd58a", "ffb35c", "ffe7b8" }
	local runs = { { 1, 3 }, { 2, 4 }, { 1, 2 }, { 3, 4 } }
	for ri, run in runs do
		local a, b = posts[run[1]], posts[run[2]]
		local n = math.floor((b - a).Magnitude / 1.9)
		local pts = g:wire(a, b, 1.7, n, 0.08)
		for i = 2, #pts - 1 do
			local p = pts[i]
			g:cyl(0.16, 0.2, p.X, p.Y - 0.12, p.Z, "2a2a2e")
			local bulb = g:ball(0.36, p.X, p.Y - 0.36, p.Z, bulbs[(i + ri) % 4 + 1], "Neon")
			if i % 7 == 3 then
				Kit.light(bulb, "ffc477", 15, 0.9)
			end
		end
	end
	-- โคมกระดาษกลางครัว
	for i, p in { { -9, 2.5 }, { 0, 2.5 }, { 9, 2.5 } } do
		local l = g:sub("Lantern", p[1], 11, p[2])
		l:rod(Vector3.new(0, 0.9, 0), Vector3.new(0, 1.7, 0), 0.06, DARK)
		local e = l:egg(2, 1.6, 2, 0, 0, 0, i == 2 and "ffd36b" or "ff6a4d", "Neon", { t = 0.1 })
		for a = -2, 2 do
			l:cyl(2.02 * math.cos(a * 0.42), 0.05, 0, a * 0.31, 0, "a92c1e")
		end
		l:cyl(0.8, 0.16, 0, 0.78, 0, GOLD, "Metal")
		l:cyl(0.8, 0.16, 0, -0.78, 0, GOLD, "Metal")
		for a = 0, 5 do
			l:rod(Vector3.new(math.cos(a) * 0.25, -0.85, math.sin(a) * 0.25), Vector3.new(math.cos(a) * 0.3, -1.7, math.sin(a) * 0.3), 0.06, GOLD)
		end
		Kit.light(e, i == 2 and "ffd08a" or "ff9a70", 18, 1.3)
	end

	-- กระดานอัปเกรด (ซ้าย)
	local u = g:sub("UpgradeBoard", -23, 0, -1, 60)
	for _, x in { -2.2, 2.2 } do
		u:box(0.35, 6, 0.35, x, 3, 0, WOOD_D, "Wood", { c = true })
	end
	u:box(5, 3.8, 0.3, 0, 4.4, 0, "20332d", "SmoothPlastic", { c = true })
	for _, y in { 2.4, 6.4 } do
		u:box(5.4, 0.3, 0.5, 0, y, 0, WOOD, "Wood")
	end
	local bf = u:box(4.6, 3.4, 0.06, 0, 4.4, 0.17, "20332d")
	Kit.text(bf, "Back", "UPGRADES\n🔥 👟 💸 😊", "fff2c4", { font = "PatrickHand" })
	for i = 0, 4 do
		u:ball(0.3, -2.2 + i * 1.1, 6.7, 0.2, "ffd36b", "Neon")
	end
	Kit.light(bf, "ffe2a8", 10, 1)
	anchorPart(interact, "Upgrade", (u.origin * CFrame.new(0, 4, 1.2)).Position, { Kind = "upgrade", Label = "Workshop", Range = 8 }, "Upgrades")
	return g
end

return T
