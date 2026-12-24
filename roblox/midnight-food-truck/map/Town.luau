--!nonstrict
-- ถนน ตึกแถว เสาไฟ รถตุ๊กตุ๊ก วัด สระบัว ต้นไม้ สัตว์
local Kit = require("../src/shared/Kit")
local N = {}
local WOOD_D, GOLD, DARK, STEEL, CREAM = "6f4524", "f0b941", "23252b", "b9bec6", "f7ecd2"

function N.ground(parent)
	local g = Kit.group(parent, "Ground")
	g:box(300, 4, 260, 0, -2.1, -20, "3d6b3a", "Grass", { c = true, shadow = false })
	-- ถนนตลาด + กระเบื้องลาย
	g:box(236, 0.2, 40, 0, 0, 33, "6d6a72", "Concrete", { c = true, shadow = false })
	local r = Kit.rng(8)
	for i = 0, 38 do
		for j = 0, 5 do
			g:box(5.7, 0.06, 5.7, -114 + i * 6, 0.11, 16 + j * 6, r.pick({ "77727c", "827c84", "6f6b75", "8a8288" }), "Pavement", { shadow = false })
		end
	end
	-- แถบพื้นหน้ารถถึงศาล
	g:box(100, 0.16, 26, 4, 0, 2, "8f7d68", "Cobblestone", { c = true, shadow = false })
	for i = 0, 58 do -- ขอบทาง
		g:box(3.9, 0.5, 0.7, -115 + i * 4, 0.15, 53, i % 2 == 0 and "e9e4da" or "c0392b", "Concrete", { shadow = false })
	end
	-- แอ่งน้ำสะท้อนไฟ ฝาท่อ เศษใบไม้
	for _, p in { { -14, 24, 7, 3.4 }, { 22, 30, 5, 2.6 }, { -46, 28, 8, 3 }, { 58, 22, 6, 3.6 }, { 4, 37, 4, 2 } } do
		g:egg(p[3], 0.08, p[4], p[1], 0.15, p[2], "2b3a66", "Glass", { t = 0.35, ref = 0.45, shadow = false })
	end
	for _, x in { -60, -8, 44 } do
		g:cyl(2.6, 0.06, x, 0.16, 33, "3a3d44", "DiamondPlate")
		g:cyl(2.8, 0.05, x, 0.15, 33, "55585f", "Metal")
	end
	for i = 1, 60 do
		g:egg(0.4, 0.04, 0.22, r.range(-100, 100), 0.17, r.range(14, 52), r.pick({ "c98d2b", "8a9a3a", "b5652a" }), nil, { r = { 0, r.range(0, 180), 0 } })
	end
	-- ทางเดินหินหลังรถไปวัด
	for i = 0, 15 do
		g:cyl(r.range(3, 4.2), 0.24, -34 + math.sin(i * 0.6) * 3, 0, -8 - i * 4.4, "a39c90", "Slate", { c = true, shadow = false })
	end
end

-- ตึกแถวเก่า
function N.shophouse(parent, x, z, ry, seed, color, sign)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "Shophouse", CFrame.new(x, 0, z) * CFrame.Angles(0, math.rad(ry), 0))
	local floors = r.int(2, 3)
	local H = 5 + floors * 9
	local trim = r.pick({ CREAM, "ffffff", "e8d9b8" })
	g:box(16, H, 12, 0, H / 2, -6, color, "Concrete", { c = true })
	g:box(16.6, 0.8, 13, 0, H + 0.3, -6, trim, "Concrete")
	g:box(16.2, 1.6, 0.5, 0, H + 1.4, 0, trim, "Concrete")
	for i = 0, 7 do
		g:cyl(1.1, 0.4, -7 + i * 2, H + 2.4, 0, trim, "Concrete", { axis = "z" })
	end
	for _, xx in { -7.8, 7.8 } do
		g:box(0.7, H, 0.7, xx, H / 2, 0.1, trim, "Concrete")
	end
	-- ชั้นล่าง: ประตูเหล็กยืด + ร้านเปิดไฟ
	local open = r.next() > 0.4
	g:box(13.4, 8, 0.3, 0, 4.2, 0.05, open and "ffcf86" or "7f8790", open and "Neon" or "Metal", { t = open and 0.25 or 0 })
	for i = 0, 16 do
		if not open or i < 4 or i > 12 then
			g:box(0.36, 8, 0.24, -6.4 + i * 0.8, 4.2, 0.28, open and "4c525b" or "8f97a1", "Metal")
		end
	end
	g:box(14.6, 0.7, 0.8, 0, 8.6, 0.3, trim, "Concrete")
	-- กันสาด
	for i = 0, 9 do
		g:box(1.5, 0.14, 3.4, -6.75 + i * 1.5, 9.4, 1.9, i % 2 == 0 and r.pick({ "2f7f56", "c0392b", "3b77c9" }) or trim, "Fabric", { r = { 14, 0, 0 } })
	end
	local board = g:box(9, 1.7, 0.3, 0, 11.2, 0.5, DARK)
	Kit.text(board, "Back", sign, r.pick({ "ff7ad0", "7dfcff", "ffe27a", "9dff8a" }), { glow = true })
	-- ชั้นบน: หน้าต่างบานเกล็ด ระเบียง แอร์ กระถาง
	for f = 1, floors - 1 do
		local y = 8 + f * 9
		for i = -1, 1 do
			local lit = r.next() > 0.35
			g:box(2.7, 4.4, 0.2, i * 4.9, y, 0.1, lit and r.pick({ "ffd58a", "ffe3ae", "ffc46b" }) or "26304a", lit and "Neon" or "Glass", { t = lit and 0.15 or 0 })
			g:box(3.2, 0.3, 0.5, i * 4.9, y + 2.35, 0.25, trim, "Concrete")
			g:box(3.4, 0.36, 0.9, i * 4.9, y - 2.4, 0.35, trim, "Concrete")
			g:box(0.12, 4.4, 0.16, i * 4.9, y, 0.24, WOOD_D, "Wood")
			g:box(2.7, 0.12, 0.16, i * 4.9, y + 0.6, 0.24, WOOD_D, "Wood")
			for _, s in { -1, 1 } do
				g:box(1.2, 4.3, 0.14, i * 4.9 + s * 1.9, y, 0.42, r.pick({ "2f7f86", "2f7f56" }), "Wood", { r = { 0, s * 24, 0 } })
			end
		end
		g:box(15.4, 0.4, 2.2, 0, y - 3.4, 1, trim, "Concrete")
		for i = 0, 14 do
			g:box(0.14, 1.7, 0.14, -7.2 + i * 1.03, y - 2.4, 2, DARK, "Metal")
		end
		g:box(15, 0.16, 0.2, 0, y - 1.5, 2, DARK, "Metal")
		local ax = r.range(-5, 5)
		g:box(2, 1.4, 1, ax, y - 2.3, 1.2, "dfe3e8", "Metal")
		g:cyl(1.1, 0.1, ax - 0.3, y - 2.3, 1.72, "4c525b", "Metal", { axis = "z" })
		for i = 0, 2 do
			local px = r.range(-6.6, 6.6)
			g:cyl(0.7, 0.7, px, y - 2.8, 1.5, "b5603a", "Slate")
			g:egg(1.2, 1.1, 1.1, px, y - 2, 1.5, r.pick({ "3f8f3a", "57a84a", "2f6f35" }), "Grass")
		end
	end
	-- ถังน้ำ เสาอากาศบนดาดฟ้า
	g:cyl(3, 3.4, 4, H + 2.4, -7, STEEL, "Metal", { ref = 0.15, shadow = true })
	g:rod(Vector3.new(-5, H, -5), Vector3.new(-5, H + 5.5, -5), 0.14, STEEL, "Metal")
	for i = 0, 3 do
		g:box(2 - i * 0.3, 0.1, 0.1, -5, H + 3.6 + i * 0.5, -5, STEEL, "Metal")
	end
end

function N.pole(parent, x, z)
	local g = Kit.group(parent, "PowerPole", CFrame.new(x, 0, z))
	g:cyl(0.9, 24, 0, 12, 0, "9a958c", "Concrete", { c = true })
	for i, y in { 21, 22.8 } do
		g:box(5.4 - i, 0.4, 0.4, 0, y, 0, "7d6a52", "Wood")
		for k = -1, 1 do
			g:cyl(0.3, 0.5, k * 1.8, y + 0.45, 0, "f0ead8")
		end
	end
	g:cyl(1.7, 2.4, 1.2, 18.6, 0, "8f97a1", "Metal")
	g:rod(Vector3.new(0, 15, 0), Vector3.new(0, 16.6, -4), 0.24, STEEL, "Metal")
	g:box(0.9, 0.4, 2.2, 0, 16.5, -4.8, "4c525b", "Metal")
	local l = g:box(0.7, 0.12, 1.8, 0, 16.26, -4.8, "ffe3ae", "Neon")
	Kit.light(l, "ffcf8a", 34, 1.6)
	return g
end

function N.cables(parent, x1, x2, z)
	local g = Kit.group(parent, "Cables")
	for i = 0, 5 do
		local y, dz = 21.4 + (i % 3) * 0.6, -1.8 + i * 0.7
		if i > 2 then
			y = 18 + i * 0.3
		end
		g:wire(Vector3.new(x1, y, z + dz * 0.3), Vector3.new(x2, y, z + dz * 0.3), 1 + i * 0.35, 7, 0.12)
	end
end

function N.tuktuk(parent, origin, c1, c2)
	local g = Kit.group(parent, "TukTuk", origin)
	g:box(4.4, 0.5, 9, 0, 1.6, 0, DARK, "Metal", { c = true })
	g:box(4.6, 1.8, 4.4, 0, 2.6, -2.2, c1, nil, { c = true })
	g:box(4.66, 0.24, 4.5, 0, 3, -2.2, c2)
	g:box(4, 0.7, 2, 0, 3.4, -2, "8b1f2a", "Fabric", { c = true })
	g:box(4, 2, 0.5, 0, 4.4, -3.4, "8b1f2a", "Fabric")
	for i = 0, 3 do
		g:cyl(0.16, 0.1, -1.5 + i, 4.4, -3.12, GOLD, "Metal", { axis = "z" })
	end
	g:box(2.6, 0.6, 1.6, 0, 3, 1.4, "8b1f2a", "Fabric")
	g:box(2.4, 2.6, 1.2, 0, 2.9, 4, c1, nil, { c = true })
	g:wedge(2.4, 1.2, 1.3, 0, 2.2, 5.1, c1, nil, { r = { 0, 180, 0 } })
	g:box(2.8, 0.24, 1.7, 0, 1.95, 5, c2)
	g:box(4, 2.3, 0.12, 0, 5.4, 3.5, "a8d8e8", "Glass", { t = 0.5, r = { -14, 0, 0 } })
	g:cyl(0.12, 2.8, 0, 4.7, 3, DARK, "Metal", { axis = "x" })
	for _, x in { -2.1, 2.1 } do
		g:rod(Vector3.new(x, 1.8, 3.8), Vector3.new(x, 6.8, 3), 0.18, GOLD, "Metal")
		g:rod(Vector3.new(x, 3, -4.2), Vector3.new(x, 6.8, -4), 0.18, GOLD, "Metal")
		g:rod(Vector3.new(x, 3.5, -0.2), Vector3.new(x, 6.8, -0.2), 0.14, GOLD, "Metal")
		g:cyl(2.2, 0.7, x, 1.1, -2.8, "1a1a1d", "Slate", { axis = "x" })
		g:cyl(1.2, 0.74, x, 1.1, -2.8, STEEL, "Metal", { axis = "x", ref = 0.2 })
		g:cyl(0.5, 0.16, x * 0.86, 3.6, 4.66, "ff5a3d", "Neon", { axis = "z" })
	end
	g:cyl(2, 0.6, 0, 1, 5, "1a1a1d", "Slate", { axis = "x" })
	g:cyl(1.1, 0.64, 0, 1, 5, STEEL, "Metal", { axis = "x", ref = 0.2 })
	g:cyl(1, 0.3, 0, 3.7, 4.7, "fff3cf", "Neon", { axis = "z" })
	g:box(4.9, 0.3, 8.2, 0, 6.95, -0.6, c2, "Fabric", { shadow = true })
	g:box(4.4, 0.3, 7.6, 0, 7.2, -0.6, c1, "Fabric")
	for i = 0, 9 do
		for _, x in { -2.45, 2.45 } do
			g:cyl(0.7, 0.08, x, 6.75, -4.3 + i * 0.82, i % 2 == 0 and c1 or GOLD, "Fabric", { axis = "x" })
		end
	end
	local t = g:box(2.4, 0.9, 0.3, 0, 7.9, 2.6, "fff3cf", "Neon")
	Kit.text(t, "Back", "TAXI", "c0271a")
	Kit.light(t, "ffe2a8", 12, 1)
	for i = 0, 6 do
		g:ball(0.24, -0.6 + i * 0.2, 4.9 - math.abs(i - 3) * -0.1, 3.75, i % 2 == 0 and "ffb01f" or "ffffff")
	end
end

function N.palm(parent, x, z, h, seed)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "Palm", CFrame.new(x, 0, z))
	local px, pz, bx, bz = 0, 0, r.range(-0.22, 0.22), r.range(-0.22, 0.22)
	local segs = 9
	for i = 0, segs - 1 do
		local nx, nz = px + bx * (1 + i * 0.25), pz + bz * (1 + i * 0.25)
		g:rod(Vector3.new(px, i * h / segs, pz), Vector3.new(nx, (i + 1.08) * h / segs, nz), 1.5 - i * 0.09, i % 2 == 0 and "8a6b4a" or "7a5c3e", "Wood", { c = i < 4, shadow = true })
		px, pz = nx, nz
	end
	for i = 0, 10 do
		local a = i * 0.571 + r.next() * 0.2
		local dx, dz = math.cos(a), math.sin(a)
		local prev = Vector3.new(px, h, pz)
		for k = 1, 4 do
			local d = k * 2.1
			local p = Vector3.new(px + dx * d, h + 1.1 * k - 0.52 * k * k + (i % 2) * 0.5, pz + dz * d)
			local mid, dir = (prev + p) / 2, (p - prev)
			local leafPart = g:box(1.9 - k * 0.3, 0.1, dir.Magnitude + 0.3, 0, 0, 0, k % 2 == 0 and "3f8f3a" or "357a33", "Grass", { shadow = k == 2 })
			leafPart.CFrame = g.origin * CFrame.lookAt(mid, p)
			prev = p
		end
	end
	for i = 0, 4 do
		g:ball(1.1, px + math.cos(i * 1.26) * 0.8, h - 0.6, pz + math.sin(i * 1.26) * 0.8, i % 2 == 0 and "6b8f3a" or "8a6b3a")
	end
end

function N.banana(parent, x, z, seed)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "BananaTree", CFrame.new(x, 0, z))
	for t = 0, 2 do
		local bx, bz, h = math.cos(t * 2.1) * 1.4, math.sin(t * 2.1) * 1.4, r.range(4.5, 7)
		g:cyl(0.95, h, bx, h / 2, bz, "8fa85a", "Grass", { c = true })
		for i = 0, 5 do
			local a = i * 1.047 + t
			local dx, dz = math.cos(a), math.sin(a)
			for k = 0, 1 do
				local p = g:box(1.6 - k * 0.4, 0.08, 2.9, 0, 0, 0, i % 2 == 0 and "57b04a" or "469a3e", "SmoothPlastic", { shadow = k == 0 })
				local at = Vector3.new(bx + dx * (1.5 + k * 2.4), h + 0.9 - k * 0.9, bz + dz * (1.5 + k * 2.4))
				p.CFrame = g.origin * CFrame.lookAt(at, at + Vector3.new(dx, 0.35 - k * 1.1, dz))
			end
		end
	end
	for i = 0, 9 do
		g:egg(0.26, 0.8, 0.26, 1.5 + math.cos(i) * 0.35, 4.6 - i * 0.14, 0.4 + math.sin(i) * 0.35, "c9d84a", nil, { r = { 20, i * 36, 0 } })
	end
	g:egg(0.6, 1.1, 0.6, 1.5, 2.9, 0.4, "7a2347")
end

function N.tree(parent, x, z, seed, flower)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "Tree", CFrame.new(x, 0, z))
	local h = r.range(7, 10)
	g:cyl(1.9, h, 0, h / 2, 0, "6b4a30", "Wood", { c = true, shadow = true })
	for i = 0, 4 do
		local a = i * 1.257
		g:rod(Vector3.new(0, h * 0.7, 0), Vector3.new(math.cos(a) * 4, h + 2.6, math.sin(a) * 4), 0.7, "6b4a30", "Wood")
		g:rod(Vector3.new(math.cos(a) * 0.7, 0.7, math.sin(a) * 0.7), Vector3.new(math.cos(a) * 2, -0.1, math.sin(a) * 2), 0.6, "6b4a30", "Wood")
	end
	for i = 0, 10 do
		local a, d = i * 2.4, i == 0 and 0 or r.range(2.5, 5)
		local s = r.range(4.6, 6.6)
		local cx, cy, cz = math.cos(a) * d, h + r.range(2, 5.5), math.sin(a) * d
		g:egg(s, s * 0.72, s, cx, cy, cz, r.pick({ "2f6f35", "3f8f3a", "357a33", "4a9a45" }), "Grass", { shadow = i % 2 == 0 })
		if flower then
			for k = 0, 3 do
				local b = r.range(0, 6.28)
				g:egg(0.6, 0.4, 0.6, cx + math.cos(b) * s * 0.46, cy + s * 0.14, cz + math.sin(b) * s * 0.46, flower)
			end
		end
	end
end

function N.bush(parent, x, z, seed)
	local r = Kit.rng(seed)
	local g = Kit.group(parent, "Bush", CFrame.new(x, 0, z))
	for i = 0, 3 do
		local s = r.range(1.8, 3)
		g:egg(s, s * 0.8, s, r.range(-1.3, 1.3), s * 0.28, r.range(-1.3, 1.3), r.pick({ "2f6f35", "3f8f3a", "357a33" }), "Grass")
	end
	for i = 0, 4 do
		g:egg(0.34, 0.3, 0.34, r.range(-1.4, 1.4), r.range(1, 1.8), r.range(-1.4, 1.4), r.pick({ "ff5d8f", "fffdf2", "ffd84a" }))
	end
end

-- วัด: เจดีย์ทอง + โบสถ์หลังคาซ้อน
function N.temple(parent, origin)
	local g = Kit.group(parent, "Temple", origin)
	g:box(76, 1.4, 34, 0, 0.7, 0, "d9cdb4", "Marble", { c = true })
	for i = 0, 3 do
		g:box(14, 0.4, 1.4, -6, 0.2 + i * 0.36, 19.8 - i * 0.9, "e8dfc8", "Marble", { c = true })
	end
	local c = g:sub("Chedi", 22, 1.4, 0)
	local y = 0
	for i = 0, 4 do
		local s = 21 - i * 2.6
		c:box(s, 1.5, s, 0, y + 0.75, 0, i % 2 == 0 and "fff4d6" or GOLD, i % 2 == 0 and "Marble" or "Metal", { c = true, shadow = true })
		y += 1.5
	end
	for i = 0, 11 do -- องค์ระฆัง
		local t = i / 11
		local d = 10.4 * (1 - t * 0.35) * math.sqrt(math.max(0.06, 1 - (t * 0.94) ^ 3.2))
		c:cyl(d + 0.6, 1.02, 0, y + 0.5, 0, i % 3 == 0 and "ffd878" or GOLD, "Metal", { ref = 0.18, shadow = true })
		y += 1
	end
	c:box(3.6, 1.5, 3.6, 0, y + 0.4, 0, "ffd878", "Metal", { ref = 0.2 })
	y += 1.2
	for i = 0, 15 do
		c:cyl(3 - i * 0.175, 0.62, 0, y + 0.3, 0, i % 2 == 0 and GOLD or "ffe08a", "Metal", { ref = 0.2 })
		y += 0.66
	end
	c:cyl(0.24, 3, 0, y + 1.4, 0, GOLD, "Metal")
	local tip = c:ball(0.8, 0, y + 3, 0, "fff2c4", "Neon")
	Kit.light(tip, "ffe2a0", 30, 1.4)
	for i = 0, 3 do -- ไฟส่องเจดีย์
		local a = i * 1.571 + 0.785
		local f = c:box(1, 0.7, 1, math.cos(a) * 14, 0.4, math.sin(a) * 14, "ffdf9e", "Neon")
		Kit.light(f, "ffc860", 38, 2.2)
	end
	-- โบสถ์
	local v = g:sub("Ubosot", -16, 1.4, -2)
	v:box(26, 9, 17, 0, 4.5, -1, "fff8ea", "Marble", { c = true })
	for i = 0, 5 do
		v:cyl(1.2, 9, -11.5 + i * 4.6, 4.5, 9.5, "fff8ea", "Marble", { c = true, shadow = true })
		v:cyl(1.7, 0.6, -11.5 + i * 4.6, 0.3, 9.5, GOLD, "Metal")
		v:cyl(1.8, 0.9, -11.5 + i * 4.6, 8.7, 9.5, GOLD, "Metal", { ref = 0.15 })
	end
	for _, x in { -8, 0, 8 } do
		v:box(3.4, 6.6, 0.3, x, 3.4, 7.55, "7a1f16", "Wood")
		v:box(3.9, 0.4, 0.5, x, 6.9, 7.6, GOLD, "Metal", { ref = 0.15 })
		for _, s in { -1.9, 1.9 } do
			v:box(0.34, 6.8, 0.5, x + s, 3.4, 7.6, GOLD, "Metal", { ref = 0.15 })
		end
		v:wedge(0.4, 1.8, 2, x, 8, 7.6, GOLD, "Metal", { r = { 0, 90, 0 } })
		v:wedge(0.4, 1.8, 2, x, 8, 7.6, GOLD, "Metal", { r = { 0, -90, 0 }, t = 1 })
		for a = 0, 5 do
			v:ball(0.24, x - 0.9 + (a % 2) * 1.8, 1.6 + (a // 2) * 1.8, 7.74, GOLD, "Metal")
		end
	end
	for t = 0, 2 do -- หลังคาสามชั้น สันขนานแกน X
		local w, d, ry = 30 - t * 5, 13.6 - t * 3, 11.6 + t * 2.5
		for _, s in { -1, 1 } do
			v:box(w, 0.5, d, 0, ry, 0.5 + s * d * 0.37, t % 2 == 0 and "c4552b" or "2f7f56", "Slate", { r = { s * 38, 0, 0 }, shadow = true })
			v:box(w, 0.56, 1, 0, ry - d * 0.27, 0.5 + s * d * 0.72, GOLD, "Metal", { r = { s * 38, 0, 0 } })
			for _, e in { -1, 1 } do
				v:box(0.6, 0.8, d + 0.6, e * w / 2, ry + 0.1, 0.5 + s * d * 0.37, GOLD, "Metal", { r = { s * 38, 0, 0 }, ref = 0.15 })
				v:rod(Vector3.new(e * w / 2, ry - d * 0.3, 0.5 + s * d * 0.78), Vector3.new(e * w / 2, ry - d * 0.3 + 1.6, 0.5 + s * d * 0.92), 0.4, GOLD, "Metal")
			end
		end
		for _, e in { -1, 1 } do
			v:rod(Vector3.new(e * w / 2, ry + d * 0.3, 0.5), Vector3.new(e * (w / 2 + 1.4), ry + d * 0.3 + 2.6, 0.5), 0.44, GOLD, "Metal")
		end
	end
	local door = v:box(0.4, 0.4, 0.4, 0, 6, 11, "ffdf9e", "Neon")
	Kit.light(door, "ffcf7a", 36, 1.8)
	-- กำแพงแก้วเตี้ย + ธงทิว
	for i = 0, 18 do
		local x = -36 + i * 4
		if x < -14 or x > 2 then
			g:box(3.4, 1.5, 0.7, x, 2.1, 16.6, "fff8ea", "Marble", { c = true })
			g:box(0.7, 2.3, 0.9, x + 2, 2.4, 16.6, GOLD, "Metal")
		end
	end
end

function N.pond(parent, origin)
	local g = Kit.group(parent, "LotusPond", origin)
	g:cyl(34, 0.3, 0, 0.02, 0, "8d8578", "Slate", { c = true, shadow = false })
	g:cyl(31, 0.12, 0, 0.16, 0, "1c4a66", "Glass", { t = 0.15, ref = 0.35, shadow = false })
	local r = Kit.rng(31)
	for i = 0, 35 do
		local a = i * 0.1745
		local s = r.range(1.6, 2.7)
		g:egg(s, s * 0.6, s * 0.9, math.cos(a) * 16.2, 0.3, math.sin(a) * 16.2, r.pick({ "8d8578", "a39c90", "77706a" }), "Slate", { r = { 0, r.range(0, 180), 0 } })
	end
	for i = 0, 25 do
		local a, d = r.range(0, 6.28), r.range(2, 13.6)
		local x, z = math.cos(a) * d, math.sin(a) * d
		local s = r.range(1.4, 2.5)
		g:cyl(s, 0.06, x, 0.26, z, r.pick({ "4a9a45", "3f8f3a", "6bb55a" }))
		if i % 3 == 0 then
			local l = g:sub("Lotus", x, 0.3, z)
			for k = 0, 7 do
				l:egg(0.32, 0.86, 0.18, math.sin(k * 0.785) * 0.4, 0.42, math.cos(k * 0.785) * 0.4, "ff8fc4", nil, { r = { 26, k * 45, 0 } })
			end
			l:ball(0.4, 0, 0.42, 0, "ffe27a")
		end
	end
	for i = 0, 6 do -- กระทง
		local a = i * 0.9
		local k = g:sub("Krathong", math.cos(a) * (5 + i), 0.28, math.sin(a) * (5 + i))
		k:cyl(1.3, 0.3, 0, 0.12, 0, "4c9a3f")
		for p = 0, 9 do
			k:egg(0.24, 0.5, 0.12, math.sin(p * 0.628) * 0.62, 0.32, math.cos(p * 0.628) * 0.62, p % 2 == 0 and "57b04a" or "ffb01f", nil, { r = { 30, p * 36, 0 } })
		end
		k:cyl(0.12, 0.6, 0, 0.55, 0, "fffdf2")
		local f = k:egg(0.18, 0.36, 0.18, 0, 1, 0, "ffb347", "Neon")
		if i % 2 == 0 then
			Kit.light(f, "ffae5a", 12, 1.2)
		end
	end
	local e = g:box(24, 0.2, 24, 0, 2.4, 0, "ffffff", nil, { t = 1 })
	Kit.particles(e, "firefly").Rate = 9
end

function N.cat(parent, origin, c1, c2, sleeping)
	local g = Kit.group(parent, "Cat", origin)
	if sleeping then
		g:egg(1.7, 0.75, 1.3, 0, 0.36, 0, c1)
		g:egg(0.75, 0.62, 0.7, 0.55, 0.42, 0.5, c1)
		g:egg(0.3, 0.2, 0.2, 0.62, 0.34, 0.84, "fffdf2")
		for i = 0, 5 do
			g:ball(0.24, -0.7 + i * 0.2, 0.18, 0.55 + math.sin(i * 0.6) * 0.18, i > 3 and c2 or c1)
		end
	else
		g:egg(0.8, 0.95, 1, 0, 0.5, -0.1, c1)
		g:egg(0.75, 0.66, 0.68, 0, 1.2, 0.25, c1)
		for _, x in { -0.18, 0.18 } do
			g:ball(0.13, x, 1.26, 0.55, "9dff6a", "Neon")
			g:cyl(0.2, 0.55, x, 0.26, 0.4, c2)
		end
		g:rod(Vector3.new(0, 0.3, -0.5), Vector3.new(0.5, 1.1, -0.9), 0.16, c2)
	end
	local hx, hy, hz = sleeping and 0.55 or 0, sleeping and 0.72 or 1.5, sleeping and 0.45 or 0.2
	for _, x in { -0.2, 0.2 } do
		g:wedge(0.1, 0.26, 0.24, hx + x, hy, hz, c2, nil, { r = { 0, 90, 0 } })
	end
	g:egg(0.5, 0.12, 0.7, sleeping and -0.2 or 0, sleeping and 0.7 or 0.92, sleeping and 0 or -0.2, c2)
end

function N.motorbike(parent, origin, color)
	local g = Kit.group(parent, "Motorbike", origin)
	for _, z in { -2, 2 } do
		g:cyl(2, 0.36, 0, 1, z, "1a1a1d", "Slate", { axis = "x" })
		g:cyl(1.3, 0.38, 0, 1, z, STEEL, "Metal", { axis = "x", ref = 0.2 })
		g:cyl(1.05, 0.4, 0, 1, z, DARK, "Metal", { axis = "x" })
	end
	g:box(0.7, 0.8, 2, 0, 1.5, 0, DARK, "Metal", { c = true })
	g:egg(0.95, 1, 2.2, 0, 2.2, -1, color)
	g:egg(0.9, 0.4, 2.4, 0, 2.8, -0.6, "1d1d20", "Fabric")
	g:box(0.8, 1.7, 0.3, 0, 2, 1.2, color, nil, { r = { -14, 0, 0 } })
	g:rod(Vector3.new(0, 1, 2), Vector3.new(0, 3.3, 1.3), 0.2, STEEL, "Metal")
	g:cyl(0.14, 1.9, 0, 3.4, 1.2, DARK, "Metal", { axis = "x" })
	g:egg(0.7, 0.7, 0.5, 0, 3.1, 1.5, color)
	g:cyl(0.46, 0.1, 0, 3.1, 1.76, "fff3cf", "Neon", { axis = "z" })
	g:cyl(0.26, 1.8, 0.5, 0.9, -1.2, STEEL, "Metal", { axis = "z" })
	g:box(0.4, 0.2, 0.1, 0, 2.3, -2.1, "ff2f2f", "Neon")
end

return N
