--!nonstrict
-- แผงตลาด โต๊ะกินข้าว ซุ้มประตู ศาลพระภูมิ แต่ละแผงหันหน้าไป +Z
local Kit = require("../src/shared/Kit")
local Food = require("../src/shared/FoodModels")
local M = {}
local WOOD, WOOD_D, GOLD, DARK, STEEL, CREAM = "a8703d", "6f4524", "f0b941", "23252b", "b9bec6", "f7ecd2"

local goods = {}
-- ผลไม้
function goods.fruit(s, r)
	local kinds = { { "ff9a2e", 0.62 }, { "e33b2e", 0.6 }, { "8fce3f", 0.66 }, { "ffcf33", 0.6 }, { "8b3fa0", 0.5 }, { "ff6f7d", 0.7 } }
	for i, k in kinds do
		local x = -4.4 + (i - 1) * 1.76
		local t = s:sub("Tray", x, 3.2, 0.2, 0, 16)
		t:box(1.6, 0.14, 2.7, 0, 0, 0, WOOD, "Wood")
		for _, xx in { -0.8, 0.8 } do
			t:box(0.08, 0.4, 2.7, xx, 0.16, 0, WOOD_D, "Wood")
		end
		t:box(1.6, 0.4, 0.08, 0, 0.16, 1.35, WOOD_D, "Wood")
		for a = 0, 1 do
			for b = 0, 3 do
				t:ball(k[2], -0.36 + a * 0.72, 0.36, -1 + b * 0.66, k[1], nil, { ref = 0.03 })
			end
		end
		for b = 0, 2 do
			t:ball(k[2], 0, 0.78, -0.7 + b * 0.66, k[1], nil, { ref = 0.03 })
		end
	end
	for i = 0, 3 do -- กล้วยแขวน
		local h = s:sub("Banana", -3.9 + i * 2.6, 7.6, 0.6)
		h:rod(Vector3.new(0, 0.6, 0), Vector3.new(0, 1.6, 0), 0.06, WOOD_D)
		for j = 0, 7 do
			h:egg(0.26, 1, 0.26, math.cos(j * 0.78) * 0.4, 0, math.sin(j * 0.78) * 0.4, j % 2 == 0 and "ffd83d" or "f2c526", nil, { r = { math.sin(j * 0.78) * 24, 0, -math.cos(j * 0.78) * 24 } })
		end
	end
end
-- ปิ้งย่างซีฟู้ด
function goods.seafood(s)
	s:box(10, 0.3, 2.6, 0, 3.15, 0, "dfe8ee", "Metal", { ref = 0.1 })
	for i = 0, 34 do
		s:box(0.45, 0.35, 0.45, -4.7 + (i % 18) * 0.55, 3.4, -0.7 + (i // 18) * 1, "e9fbff", "Ice", { t = 0.3, r = { i * 23, i * 41, 0 } })
	end
	for i = 0, 4 do -- ปลา
		local f = s:sub("Fish", -4 + i * 1.1, 3.75, 0, 80 + i * 4)
		f:egg(1.9, 0.42, 0.7, 0, 0, 0, i % 2 == 0 and "8fb3c9" or "f08a75", "SmoothPlastic", { ref = 0.12 })
		f:wedge(0.08, 0.7, 0.6, -1.05, 0, 0, "6b8fa6", nil, { r = { 90, 90, 0 } })
		f:ball(0.12, 0.7, 0.14, 0.2, "111111")
	end
	for i = 0, 2 do -- กุ้งมังกร
		local l = s:sub("Lobster", 1.9 + i * 1.25, 3.75, 0.1, 90)
		for j = 0, 5 do
			l:egg(0.5, 0.4 - j * 0.03, 0.62 - j * 0.05, 0.6 - j * 0.32, 0, 0, j % 2 == 0 and "e8432a" or "ff6a4a")
		end
		for _, z in { -0.5, 0.5 } do
			l:egg(0.6, 0.3, 0.34, 1.25, 0, z, "d8321c")
			l:rod(Vector3.new(0.6, 0, z * 0.4), Vector3.new(1.1, 0, z), 0.12, "d8321c")
			l:rod(Vector3.new(0.8, 0.1, z * 0.2), Vector3.new(1.8, 0.7, z * 1.2), 0.04, "ff8c61")
		end
	end
	local top = s:box(0.2, 0.1, 0.2, 0, 4, 0, DARK, nil, { t = 1 })
	Kit.particles(top, "steam", 1.2)
end
-- โคมไฟ
function goods.lantern(s, r)
	local cols = { "ff5a4a", "ffb02e", "ff7ab0", "58d6c9", "a77bff", "ffe27a" }
	for i = 0, 11 do
		local x, y, z = -4.6 + (i % 6) * 1.84, 7.9 - (i // 6) * 1.7, i // 6 == 0 and 1.1 or -0.4
		local c = cols[i % 6 + 1]
		s:rod(Vector3.new(x, y + 0.5, z), Vector3.new(x, 9, z), 0.04, DARK)
		if i % 3 == 0 then
			s:box(0.8, 1.1, 0.8, x, y, z, c, "Neon", { t = 0.1 })
			for _, yy in { -0.58, 0.58 } do
				s:box(0.95, 0.1, 0.95, x, y + yy, z, WOOD_D, "Wood")
			end
		else
			s:egg(1.15, 1, 1.15, x, y, z, c, "Neon", { t = 0.1 })
			s:cyl(0.5, 0.1, x, y + 0.5, z, GOLD, "Metal")
			s:cyl(0.5, 0.1, x, y - 0.5, z, GOLD, "Metal")
		end
		s:cyl(0.08, 0.6, x, y - 0.95, z, GOLD)
	end
	for i = 0, 5 do -- โคมดอกบัววางบนโต๊ะ
		local l = s:sub("Lotus", -4.4 + i * 1.76, 3.1, 0.3)
		for k = 0, 7 do
			l:egg(0.24, 0.62, 0.14, math.sin(k * 0.785) * 0.4, 0.25, math.cos(k * 0.785) * 0.4, "ff9ac6", nil, { r = { 28, k * 45, 0 } })
		end
		l:ball(0.42, 0, 0.34, 0, "ffe27a", "Neon")
	end
end
-- เสื้อผ้า
function goods.clothes(s, r)
	s:cyl(0.12, 10.4, 0, 7.8, 0.6, STEEL, "Metal", { axis = "x" })
	local cols = { "e8503a", "3b77c9", "f0b941", "5a9e4b", "f7ecd2", "8a4fbf", "ff8fb3", "2a9c9d", "33363d" }
	for i = 1, 9 do
		local h = s:sub("Shirt", -5 + i, 6.4, 0.6, r.range(68, 100))
		h:rod(Vector3.new(0, 1.05, 0), Vector3.new(0, 1.4, 0), 0.05, STEEL, "Metal")
		h:box(1.3, 1.7, 0.2, 0, 0, 0, cols[i], "Fabric")
		for _, x in { -0.85, 0.85 } do
			h:box(0.6, 0.62, 0.2, x, 0.5, 0, cols[i], "Fabric", { r = { 0, 0, x > 0 and -24 or 24 } })
		end
		h:cyl(0.5, 0.22, 0, 0.86, 0, "2b2b30", nil, { axis = "z" })
		h:egg(0.6, 0.5, 0.24, 0, 0.05, 0, cols[(i + 3) % 9 + 1])
	end
	for i = 0, 5 do -- กางเกงช้างพับซ้อน
		for j = 0, 3 do
			s:box(1.4, 0.2, 1.9, -4.3 + i * 1.72, 3.1 + j * 0.21, 0, cols[(i * 2 + j) % 9 + 1], "Fabric", { r = { 0, r.range(-4, 4), 0 } })
		end
	end
end
-- ของทอด/ลูกชิ้น
function goods.skewers(s, r)
	s:box(10, 0.4, 2.6, 0, 3.2, 0, STEEL, "Metal", { ref = 0.12 })
	local cols = { "c9772e", "e8a951", "b5512a", "f2c8a0", "d8402f" }
	for i = 0, 15 do
		local x = -4.6 + i * 0.61
		local c = cols[i % 5 + 1]
		s:cyl(0.06, 2.3, x, 3.6, 0.1, "e4bf85", "Wood", { axis = "z" })
		for j = 0, 3 do
			if i % 3 == 0 then
				s:box(0.42, 0.3, 0.36, x, 3.62, -0.8 + j * 0.42, c)
			else
				s:ball(0.42, x, 3.64, -0.8 + j * 0.42, c)
			end
		end
	end
	for i = 0, 2 do
		s:cyl(0.8, 0.9, -3.6 + i * 3.6, 3.8, -1, ({ "d8402f", "f0b941", "5a9e4b" })[i + 1])
		s:cyl(0.3, 0.4, -3.6 + i * 3.6, 4.4, -1, CREAM)
	end
	local top = s:box(0.2, 0.1, 0.2, 0, 4, 0, DARK, nil, { t = 1 })
	Kit.particles(top, "smoke", 0.6)
end
-- น้ำปั่น
function goods.drinks(s)
	local cols = { "ff8a2b", "ff5d7a", "7bd65a", "ffd83d", "9a6bff", "4fc3ff", "ff9ad0", "fdf6e6" }
	for i = 0, 7 do
		local x = -4.6 + i * 1.3
		s:cyl(0.95, 0.25, x, 3.1, -0.4, WOOD, "Wood")
		s:cyl(0.8, 1.2, x, 3.85, -0.4, cols[i + 1])
		s:cyl(0.92, 1.5, x, 3.95, -0.4, "ffffff", "Glass", { t = 0.72 })
		s:cyl(0.98, 0.14, x, 4.75, -0.4, STEEL, "Metal", { ref = 0.2 })
		s:cyl(0.5, 0.8, x, 3.4, 0.8, cols[(i + 2) % 8 + 1])
		s:egg(0.52, 0.42, 0.52, x, 3.85, 0.8, "ffffff", "Glass", { t = 0.5 })
		s:cyl(0.06, 1.1, x + 0.06, 4.05, 0.8, cols[(i + 5) % 8 + 1], nil, { r = { 0, 0, -8 } })
	end
end
-- ของเล่น/ตุ๊กตา
function goods.toys(s, r)
	local cols = { "ff9ad0", "8fd0ff", "ffe27a", "b7f0a0", "d8b4ff", "ffb38a" }
	for i = 0, 9 do
		local back = i // 5 == 0
		local t = s:sub("Plush", -4.2 + (i % 5) * 2.1, back and 4.3 or 3.05, back and -0.8 or 0.6, r.range(-15, 15))
		local c = cols[i % 6 + 1]
		t:egg(1, 1, 0.9, 0, 0.5, 0, c)
		t:egg(0.95, 0.85, 0.85, 0, 1.25, 0.04, c)
		for _, x in { -0.32, 0.32 } do
			if i % 2 == 0 then
				t:ball(0.34, x, 1.66, 0, c)
			else
				t:egg(0.22, 0.75, 0.18, x * 0.7, 1.9, 0, c, nil, { r = { 0, 0, x > 0 and -12 or 12 } })
			end
			t:ball(0.12, x * 0.55, 1.32, 0.43, "1b1b1f")
			t:egg(0.36, 0.3, 0.42, x * 1.1, 0.16, 0.3, c)
		end
		t:egg(0.36, 0.26, 0.2, 0, 1.14, 0.42, "fff7ec")
	end
	s:box(10, 1.2, 1.1, 0, 3.6, -0.9, "d8402f", "Wood")
	for i = 0, 6 do -- ลูกโป่ง
		local x, y = -4.5 + i * 1.5, 9.8 + (i % 3) * 0.8
		s:egg(1.1, 1.3, 1.1, x, y, 2.4, cols[i % 6 + 1], nil, { ref = 0.08 })
		s:rod(Vector3.new(x, y - 0.6, 2.4), Vector3.new(x * 0.9, 3.4, 1.4), 0.03, "ffffff")
	end
end
-- ดอกไม้/พวงมาลัย
function goods.flowers(s, r)
	local cols = { "ffffff", "ffb01f", "ff5d8f", "ffd84a", "c08bff" }
	for i = 0, 6 do
		local x = -4.5 + i * 1.5
		s:cyl(1, 1, x, 3.5, 0, i % 2 == 0 and "3b77c9" or "d7dbe0", "Metal")
		for j = 0, 8 do
			local a, d = r.range(0, 6.28), r.range(0, 0.55)
			local fx, fz, fy = x + math.cos(a) * d, math.sin(a) * d, r.range(4.6, 5.3)
			s:rod(Vector3.new(x, 3.9, 0), Vector3.new(fx, fy, fz), 0.05, "4b9b3b")
			s:egg(0.42, 0.34, 0.42, fx, fy, fz, cols[(i + j // 4) % 5 + 1])
		end
	end
	for i = 0, 7 do
		local x = -4.5 + i * 1.28
		for j = 0, 9 do
			local a = j * 0.628
			s:ball(0.23, x + math.sin(a) * 0.36, 7.4 + math.cos(a) * 0.62, 1.4, j % 5 == 0 and "ffb01f" or "fffdf2")
		end
		s:cyl(0.14, 0.6, x, 6.4, 1.4, "d8402f")
	end
end
-- ผัดไทย/ของกินร้านเพื่อนบ้าน
function goods.dessert(s, r)
	for i = 0, 11 do
		local id = ({ "mangorice", "padthai", "mooping", "somtam" })[i % 4 + 1]
		local cf = s.origin * CFrame.new(-4.4 + (i % 6) * 1.76, 3.02 + (i // 6) * 0.5, 0.75 - (i // 6) * 1.5)
		local m = Food.build(id, cf, true, 0.85)
		m.Parent = s.model
	end
	s:box(10, 0.5, 1.4, 0, 3.24, -0.75, WOOD, "Wood")
	s:box(10.4, 0.08, 0.1, 0, 5, 1.5, STEEL, "Metal")
	s:box(10.4, 1.7, 0.06, 0, 4.1, 1.5, "ffffff", "Glass", { t = 0.8 })
end
M.goods = goods

-- แผงมาตรฐาน กว้าง 12 ลึก ~5
function M.stall(parent, kind, sign, origin, c1, c2, seed)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "Stall_" .. kind, origin)
	-- โต๊ะ + ผ้าคลุมระบาย
	g:box(11.4, 0.22, 3.6, 0, 2.9, 0, WOOD, "WoodPlanks", { c = true })
	g:box(11, 2.8, 3.2, 0, 1.4, 0, c1, "Fabric", { c = true })
	for i = 0, 10 do
		g:box(1, 0.9, 0.1, -5 + i, 2.4, 1.86, i % 2 == 0 and c2 or c1, "Fabric")
		g:cyl(1, 0.1, -5 + i, 1.95, 1.86, i % 2 == 0 and c2 or c1, "Fabric", { axis = "z" })
	end
	-- เสา
	for _, x in { -5.7, 5.7 } do
		for _, z in { -2.4, 2.4 } do
			g:cyl(0.26, z > 0 and 9 or 10, x, z > 0 and 4.5 or 5, z, STEEL, "Metal", { c = true })
			g:cyl(0.7, 0.2, x, 0.1, z, DARK, "Metal")
		end
	end
	-- หลังคาผ้าใบลายทาง
	for i = 0, 11 do
		local c = i % 2 == 0 and c1 or c2
		g:box(1.02, 0.14, 6.6, -5.6 + i * 1.02, 9.55, 0.1, c, "Fabric", { r = { 9, 0, 0 } })
		g:box(1.02, 0.75, 0.1, -5.6 + i * 1.02, 8.62, 3.35, c, "Fabric")
		g:cyl(1.02, 0.1, -5.6 + i * 1.02, 8.25, 3.35, c, "Fabric", { axis = "z" })
	end
	-- ป้าย
	g:box(8.6, 1.7, 0.3, 0, 10.9, 2.6, DARK, nil, { shadow = true })
	g:box(9, 0.18, 0.44, 0, 11.8, 2.6, GOLD, "Metal", { ref = 0.15 })
	g:box(9, 0.18, 0.44, 0, 10, 2.6, GOLD, "Metal", { ref = 0.15 })
	for _, x in { -3.6, 3.6 } do
		g:rod(Vector3.new(x, 9.3, 2.4), Vector3.new(x, 10, 2.5), 0.16, STEEL, "Metal")
	end
	local f = g:box(8.2, 1.5, 0.06, 0, 10.9, 2.78, DARK)
	Kit.text(f, "Back", sign, c2, { glow = true })
	-- ไฟหลอด
	for i = 0, 2 do
		local x = -3.7 + i * 3.7
		g:rod(Vector3.new(x, 8.9, 0.8), Vector3.new(x, 9.4, 0.8), 0.05, DARK)
		g:cyl(0.7, 0.24, x, 8.8, 0.8, DARK, "Metal")
		local b = g:ball(0.5, x, 8.5, 0.8, "ffe9bd", "Neon")
		if i == 1 then
			Kit.light(b, "ffd08a", 18, 1.6)
		end
	end
	goods[kind](g, r)
	-- ของหลังแผง: ลัง ถังน้ำแข็ง เก้าอี้ ป้ายราคา
	g:box(2.2, 1.6, 1.6, -4.2, 0.8, -3.6, WOOD, "WoodPlanks", { c = true, r = { 0, r.range(-12, 12), 0 } })
	g:box(2.4, 1.7, 1.8, 3.8, 0.85, -3.7, "3b9fd6", nil, { c = true, r = { 0, r.range(-12, 12), 0 } })
	g:box(2.5, 0.3, 1.9, 3.8, 1.8, -3.7, "ffffff", nil, { r = { 0, 4, 0 } })
	M.stool(g, 0.4, -3.6, "d8402f")
	local price = g:box(1.5, 0.95, 0.08, 4.4, 4.2, 1.55, "ffe27a", nil, { r = { 0, 0, r.range(-5, 5) } })
	Kit.text(price, "Back", ({ "฿20", "฿35", "฿40", "฿59", "฿99" })[r.int(1, 5)], "c0271a", { font = "PermanentMarker" })
	return g
end

function M.stool(g, x, z, color)
	local s = g:sub("Stool", x, 0, z)
	s:cyl(1.5, 0.18, 0, 1.75, 0, color, nil, { c = true })
	s:cyl(0.4, 0.2, 0, 1.76, 0, DARK)
	s:cyl(1.3, 0.14, 0, 0.7, 0, color)
	for i = 0, 3 do
		local a = i * 1.571 + 0.785
		s:rod(Vector3.new(math.cos(a) * 0.55, 1.7, math.sin(a) * 0.55), Vector3.new(math.cos(a) * 0.82, 0, math.sin(a) * 0.82), 0.22, color)
	end
end

function M.table(parent, origin, seed)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "DiningTable", origin)
	g:box(4.6, 0.16, 3.2, 0, 2.9, 0, "dfe3e8", "Metal", { c = true, ref = 0.12 })
	g:box(4.7, 0.1, 3.3, 0, 2.82, 0, "8c929b", "Metal")
	for _, x in { -1.9, 1.9 } do
		g:rod(Vector3.new(x, 0, -1.3), Vector3.new(x, 2.8, 1.2), 0.14, STEEL, "Metal")
		g:rod(Vector3.new(x, 0, 1.3), Vector3.new(x, 2.8, -1.2), 0.14, STEEL, "Metal")
	end
	for i, p in { { -1.4, 2.7 }, { 1.4, 2.7 }, { -1.4, -2.7 }, { 1.4, -2.7 } } do
		M.stool(g, p[1] + r.range(-0.3, 0.3), p[2] + r.range(-0.3, 0.3), i % 2 == 0 and "d8402f" or "3b77c9")
	end
	for i = 0, 2 do
		local id = r.pick({ "padthai", "mooping", "somtam", "mangorice", "thaitea" })
		local m = Food.build(id, g.origin * CFrame.new(-1.4 + i * 1.4, 2.98, r.range(-0.7, 0.7)) * CFrame.Angles(0, r.range(0, 6), 0), true, 0.8)
		m.Parent = g.model
	end
	g:cyl(0.4, 0.6, 0.1, 3.28, -1.1, "ff9ac6")
	g:egg(0.4, 0.4, 0.3, 0.1, 3.6, -1.1, "ffffff")
end

-- ศาลพระภูมิ + ที่หยิบน้ำแดง
function M.spiritHouse(parent, origin)
	local g = Kit.group(parent, "SpiritHouse", origin)
	g:cyl(7.4, 0.4, 0, 0.2, 0, "d9cdb4", "Marble", { c = true })
	g:cyl(6.6, 0.3, 0, 0.5, 0, "efe6d0", "Marble", { c = true })
	for i, d in { { 2.6, 0.5 }, { 2.1, 0.4 }, { 1.4, 2.6 }, { 1.9, 0.4 }, { 2.4, 0.3 } } do
		local y = ({ 0.9, 1.35, 2.8, 4.25, 4.6 })[i]
		g:box(d[1], d[2], d[1], 0, y, -0.8, i % 2 == 1 and "fff8ea" or GOLD, i % 2 == 1 and "Marble" or "Metal", { c = true, shadow = true })
	end
	g:box(4.4, 0.24, 4.4, 0, 4.85, -0.8, "fff8ea", "Marble", { c = true })
	for i = 0, 11 do -- ระเบียง
		local side, k = i // 3, i % 3
		local off = -1.4 + k * 1.4
		local x, z = ({ off, off, -2.05, 2.05 })[side + 1], ({ -2.05, 2.05, off, off })[side + 1]
		g:cyl(0.16, 0.6, x, 5.25, z - 0.8, GOLD, "Metal")
		g:ball(0.24, x, 5.62, z - 0.8, GOLD, "Metal")
	end
	-- ตัวเรือน
	g:box(2.4, 1.9, 2.4, 0, 5.95, -0.8, "c0392b")
	for _, x in { -1.1, 1.1 } do
		for _, z in { -1.1, 1.1 } do
			g:cyl(0.24, 2, x, 5.95, z - 0.8, GOLD, "Metal", { ref = 0.15 })
		end
	end
	g:box(1.1, 1.4, 0.1, 0, 5.7, 0.42, "5a1a12")
	local glow = g:egg(0.6, 0.8, 0.3, 0, 5.7, 0.42, "ffd36b", "Neon")
	Kit.light(glow, "ffcf7a", 16, 1.5)
	-- หลังคาจั่วซ้อนสามชั้น ช่อฟ้า
	for i = 0, 2 do
		local w, y = 3.5 - i * 0.8, 7.2 + i * 0.62
		for _, sd in { -1, 1 } do
			g:box(w * 0.62, 0.16, w, sd * w * 0.24, y, -0.8, i % 2 == 0 and "c0392b" or "2f7f56", nil, { r = { 0, 0, -sd * 42 } })
			g:box(w * 0.64, 0.1, 0.16, sd * w * 0.24, y + 0.06, -0.8 + w / 2, GOLD, "Metal", { r = { 0, 0, -sd * 42 }, ref = 0.2 })
			g:box(w * 0.64, 0.1, 0.16, sd * w * 0.24, y + 0.06, -0.8 - w / 2, GOLD, "Metal", { r = { 0, 0, -sd * 42 }, ref = 0.2 })
			g:rod(Vector3.new(sd * w * 0.46, y - w * 0.2, -0.8 + w / 2), Vector3.new(sd * w * 0.62, y - w * 0.08, -0.8 + w / 2), 0.12, GOLD, "Metal")
		end
		g:rod(Vector3.new(0, y + w * 0.2, -0.8 + w / 2), Vector3.new(0, y + w * 0.2 + 0.7, -0.4 + w / 2), 0.13, GOLD, "Metal")
	end
	g:cyl(0.5, 0.5, 0, 9.4, -0.8, GOLD, "Metal")
	g:cyl(0.26, 0.9, 0, 10, -0.8, GOLD, "Metal", { ref = 0.2 })
	g:cyl(0.1, 0.9, 0, 10.8, -0.8, GOLD, "Metal")
	-- โต๊ะเครื่องไหว้ + น้ำแดงเรียงแถว
	g:box(4.8, 0.2, 1.7, 0, 2.7, 2.1, "c0392b", nil, { c = true })
	g:box(4.6, 1.1, 1.5, 0, 2.1, 2.1, GOLD, "Fabric", { c = true })
	for _, x in { -2.1, 2.1 } do
		for _, z in { 1.5, 2.7 } do
			g:cyl(0.24, 2.2, x, 1.5, z, WOOD_D, "Wood")
		end
	end
	for i = 0, 4 do
		local m = Food.build("redsoda", g.origin * CFrame.new(-1.8 + i * 0.9, 2.82, 2.3), true, 0.8)
		m.Parent = g.model
	end
	g:cyl(0.8, 0.5, 0, 3.05, 1.6, GOLD, "Metal", { ref = 0.2 })
	for i = 0, 6 do
		g:cyl(0.04, 1, math.cos(i) * 0.2, 3.7, 1.6 + math.sin(i) * 0.2, "c0392b")
		local tip = g:ball(0.07, math.cos(i) * 0.2, 4.2, 1.6 + math.sin(i) * 0.2, "ff8a3d", "Neon")
		if i == 0 then
			Kit.particles(tip, "incense")
		end
	end
	for _, x in { -1.1, 1.1 } do
		g:cyl(0.2, 0.7, x, 3.15, 1.6, "ffd84a")
		g:egg(0.14, 0.26, 0.14, x, 3.65, 1.6, "ffb347", "Neon")
	end
	-- ผ้าสามสี + พวงมาลัย + ช้างปั้นคู่
	for i, c in { "ff5d8f", "ffd84a", "4fae5a" } do
		g:cyl(1.95 + i * 0.03, 0.26, 0, 3.5 - i * 0.27, -0.8, c, "Fabric")
	end
	for _, x in { -2.6, 2.6 } do
		local e = g:sub("Elephant", x, 0.65, 0.6, x > 0 and -15 or 15)
		e:egg(1.1, 1, 1.5, 0, 1, 0, "f6f1e4", "Marble")
		e:egg(0.8, 0.85, 0.8, 0, 1.4, 0.85, "f6f1e4", "Marble")
		for _, xx in { -0.42, 0.42 } do
			e:egg(0.12, 0.7, 0.6, xx * 1.2, 1.4, 0.7, "f2c9c2", "Marble", { r = { 0, xx * 60, 0 } })
			for _, zz in { -0.45, 0.45 } do
				e:cyl(0.4, 0.7, xx * 0.75, 0.35, zz, "f6f1e4", "Marble")
			end
			e:rod(Vector3.new(xx * 0.5, 1.15, 1.15), Vector3.new(xx * 0.7, 1.05, 1.6), 0.1, "ffffff")
			e:ball(0.1, xx * 0.7, 1.55, 1.17, "1b1b1f")
		end
		for k = 0, 4 do
			e:ball(0.28 - k * 0.025, 0, 1.25 - k * 0.2, 1.25 + math.sin(k * 0.7) * 0.16, "f6f1e4", "Marble")
		end
		e:box(0.9, 0.08, 0.8, 0, 1.5, -0.05, "d8402f", "Fabric")
		e:box(0.92, 0.09, 0.2, 0, 1.51, -0.05, GOLD, "Fabric")
	end
	return g
end

-- ซุ้มประตูตลาด ทอดข้ามถนน (กว้างตามแกน Z)
function M.gate(parent, origin)
	local g = Kit.group(parent, "MarketGate", origin)
	for _, z in { -13, 13 } do
		g:box(2.6, 1.4, 2.6, 0, 0.7, z, "8b3f2a", "Brick", { c = true })
		g:cyl(1.5, 15, 0, 8.4, z, "c0392b", nil, { c = true, shadow = true })
		for i = 0, 4 do
			g:cyl(1.66, 0.3, 0, 2.6 + i * 3.1, z, GOLD, "Metal", { ref = 0.2 })
		end
		local l = g:egg(2.2, 1.9, 2.2, 0, 11, z * 0.8, "ff5a4a", "Neon", { t = 0.1 })
		g:cyl(0.9, 0.2, 0, 11.95, z * 0.8, GOLD, "Metal")
		g:cyl(0.9, 0.2, 0, 10.05, z * 0.8, GOLD, "Metal")
		g:cyl(0.12, 1.2, 0, 9.4, z * 0.8, GOLD)
		Kit.light(l, "ff8a6a", 24, 1.6)
	end
	g:box(1.2, 1.2, 29, 0, 15.4, 0, "c0392b", nil, { shadow = true })
	g:box(1, 4, 21, 0, 18, 0, "191b2e", nil, { shadow = true })
	for _, y in { 16, 20 } do
		g:box(1.3, 0.3, 21.6, 0, y, 0, GOLD, "Metal", { ref = 0.2 })
	end
	for _, side in { "Left", "Right" } do
		local x = side == "Right" and 0.55 or -0.55
		local a = g:box(0.08, 2.3, 19, x, 18.7, 0, "191b2e")
		Kit.text(a, side, "MIDNIGHT MARKET", "ff7ad0", { glow = true, font = "LuckiestGuy", stroke = "7a1c58" })
		local b = g:box(0.08, 1.2, 19, x, 16.9, 0, "191b2e")
		Kit.text(b, side, "ตลาดนัดเที่ยงคืน", "ffe27a", { glow = true })
	end
	for i = 0, 20 do
		g:ball(0.36, 0, 20.4, -10 + i, i % 2 == 0 and "ffe27a" or "ff7ad0", "Neon")
	end
	for _, z in { -14.8, 14.8 } do -- ปลายงอน
		g:rod(Vector3.new(0, 15.6, z * 0.95), Vector3.new(0, 17.6, z * 1.08), 0.5, GOLD, "Metal")
		g:ball(0.7, 0, 17.8, z * 1.09, GOLD, "Metal")
	end
end

return M
