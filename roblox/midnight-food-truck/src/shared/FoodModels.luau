--!nonstrict
-- โมเดลอาหาร/วัตถุดิบแบบละเอียด ใช้ทั้งของที่ถือในมือและของโชว์ในฉาก
local Kit = require("./Kit")

local M = {}
local B = {}
M.builders = B

local function plate(g, rim)
	g:cyl(1.5, 0.08, 0, 0.04, 0, "f6f3ea", "SmoothPlastic", { ref = 0.05 })
	g:cyl(1.68, 0.06, 0, 0.1, 0, rim or "2f7f86", "SmoothPlastic")
	g:cyl(1.5, 0.07, 0, 0.11, 0, "fbf9f2", "SmoothPlastic", { ref = 0.05 })
end
local function leaf(g, sx, sz)
	g:box(sx, 0.05, sz, 0, 0.03, 0, "3f8f3a", "Grass", { r = { 0, 8, 0 } })
	g:box(sx, 0.05, sz, 0, 0.06, 0, "57a84a", "SmoothPlastic", { r = { 0, -6, 0 } })
	g:box(sx, 0.055, 0.05, 0, 0.065, 0, "8fce72", "SmoothPlastic", { r = { 0, -6, 0 } })
end
local function shrimp(g, x, y, z, ry)
	local s = g:sub("Shrimp", x, y, z, ry)
	for i = 0, 4 do
		local a = math.rad(-60 + i * 48)
		s:egg(0.2 - i * 0.02, 0.17 - i * 0.012, 0.2 - i * 0.02, math.cos(a) * 0.2, 0, math.sin(a) * 0.2, i % 2 == 0 and "ff8c61" or "ffb08c")
	end
	s:wedge(0.05, 0.14, 0.2, -0.2, 0.02, 0.2, "e8552f", "SmoothPlastic", { r = { 0, 40, 0 } })
end

-- ===== อาหารปรุงเสร็จ =====
function B.padthai(g)
	plate(g)
	local r = Kit.rng(11)
	for i = 1, 26 do
		local a, d = r.range(0, 360), r.range(0, 0.42)
		g:cyl(
			0.075,
			r.range(0.5, 0.85),
			math.cos(math.rad(a)) * d * 0.6,
			0.2 + r.next() * 0.26,
			math.sin(math.rad(a)) * d * 0.6,
			r.pick({ "e8a951", "d98f3a", "f0bd6c" }),
			"SmoothPlastic",
			{ axis = "x", r = { 0, a, r.range(-16, 16) } }
		)
	end
	shrimp(g, -0.24, 0.5, 0.12, 20)
	shrimp(g, 0.22, 0.52, -0.06, 150)
	shrimp(g, 0.02, 0.48, 0.32, 260)
	for i = 1, 7 do
		g:box(
			0.05,
			0.05,
			r.range(0.25, 0.45),
			r.range(-0.35, 0.35),
			0.47 + r.next() * 0.08,
			r.range(-0.35, 0.35),
			i % 2 == 0 and "5fb548" or "f4f1df",
			"SmoothPlastic",
			{ r = { r.range(-20, 20), r.range(0, 180), 0 } }
		)
	end
	g:wedge(0.12, 0.2, 0.34, 0.58, 0.2, 0.2, "9bd64a", "SmoothPlastic", { r = { 0, 60, 0 } })
	for i = 1, 8 do
		g:ball(0.07, -0.55 + r.range(-0.1, 0.1), 0.18, -0.2 + r.range(-0.12, 0.12), "c98d4b")
	end
end
function B.mooping(g)
	leaf(g, 1.9, 1.2)
	for i = -1, 1 do
		local s = g:sub("Skewer", 0, 0.18, i * 0.32, i * 5)
		s:cyl(0.05, 2, 0.12, 0, 0, "d9b377", "Wood", { axis = "x" })
		for k = 0, 3 do
			s:egg(0.42, 0.24, 0.3, -0.62 + k * 0.33, 0.02, 0, k % 2 == 0 and "a9582c" or "8e4522")
			s:box(0.05, 0.03, 0.24, -0.62 + k * 0.33, 0.14, 0, "4b2412", "SmoothPlastic", { r = { 0, 20, 0 } })
			s:ball(0.05, -0.55 + k * 0.33, 0.15, 0.05, "ffd98a", nil, { ref = 0.2 })
		end
	end
	g:cyl(0.4, 0.2, 0.72, 0.14, -0.42, "fafafa")
	g:cyl(0.33, 0.04, 0.72, 0.24, -0.42, "a3260f", nil, { ref = 0.15 })
end
function B.thaitea(g)
	g:cyl(0.62, 1, 0, 0.5, 0, "ff9a3d", "SmoothPlastic", { t = 0.05 })
	g:cyl(0.7, 1.18, 0, 0.59, 0, "ffffff", "Glass", { t = 0.72 })
	g:cyl(0.6, 0.16, 0, 1.03, 0, "ffe6c4")
	for i = 0, 3 do
		g:box(0.2, 0.2, 0.2, math.cos(i * 1.7) * 0.15, 1.08, math.sin(i * 1.7) * 0.15, "e8fbff", "Ice", { t = 0.35, r = { i * 25, i * 40, 12 } })
	end
	g:cyl(0.74, 0.05, 0, 1.19, 0, "ffffff", "Glass", { t = 0.45 })
	g:cyl(0.09, 1.35, 0.12, 1.05, 0, "f0466a", nil, { r = { 0, 0, -9 } })
	g:cyl(0.72, 0.34, 0, 0.55, 0, "f7f0dd")
	g:egg(0.05, 0.22, 0.26, 0.36, 0.55, 0, "e8672a")
end
function B.somtam(g)
	plate(g, "c9472e")
	local r = Kit.rng(23)
	for i = 1, 30 do
		g:box(
			0.05,
			0.05,
			r.range(0.4, 0.7),
			r.range(-0.3, 0.3),
			0.18 + r.next() * 0.3,
			r.range(-0.3, 0.3),
			r.pick({ "e8eec0", "d5e59a", "f2f0d0", "f3a85c" }),
			"SmoothPlastic",
			{ r = { r.range(-22, 22), r.range(0, 180), 0 } }
		)
	end
	for i = 0, 4 do
		local a = i * 1.26
		g:egg(0.24, 0.2, 0.24, math.cos(a) * 0.4, 0.34, math.sin(a) * 0.4, "e33b2e", nil, { ref = 0.08 })
	end
	for i = 1, 4 do
		g:cyl(0.07, 0.42, r.range(-0.3, 0.3), 0.5, r.range(-0.3, 0.3), "4b9b3b", nil, { axis = "x", r = { 0, r.range(0, 180), 0 } })
		g:cyl(0.05, 0.2, r.range(-0.3, 0.3), 0.52, r.range(-0.3, 0.3), "ff2a1a", nil, { axis = "x", r = { 0, r.range(0, 180), 0 } })
	end
end
function B.mangorice(g)
	leaf(g, 1.8, 1.4)
	g:egg(0.95, 0.6, 0.8, -0.38, 0.3, 0, "fdfbf4")
	local r = Kit.rng(5)
	for i = 1, 16 do
		g:egg(0.07, 0.04, 0.05, -0.38 + r.range(-0.25, 0.25), 0.58, r.range(-0.2, 0.2), "3b3226")
	end
	for i = 0, 5 do
		g:egg(0.16, 0.42, 0.72, 0.18 + i * 0.12, 0.26, 0, i % 2 == 0 and "ffc21f" or "ffb000", nil, { r = { 0, 0, -28 } })
	end
	g:egg(0.12, 0.05, 0.3, -0.38, 0.62, 0.18, "4fa64a", nil, { r = { 0, 40, 0 } })
end
-- ของไหว้: น้ำแดงขวดแก้วเสียบหลอด บนพานทอง
function B.redsoda(g)
	g:cyl(0.95, 0.07, 0, 0.3, 0, "f2c14e", "Metal", { ref = 0.25 })
	g:cyl(0.3, 0.26, 0, 0.15, 0, "d9a336", "Metal", { ref = 0.2 })
	g:cyl(0.6, 0.06, 0, 0.03, 0, "f2c14e", "Metal", { ref = 0.25 })
	g:cyl(0.42, 0.62, 0, 0.64, 0, "ff1f3d", "Glass", { t = 0.12 })
	g:cyl(0.44, 0.22, 0, 0.66, 0, "ffffff")
	g:egg(0.42, 0.34, 0.42, 0, 0.98, 0, "ff3b55", "Glass", { t = 0.15 })
	g:cyl(0.17, 0.4, 0, 1.24, 0, "ff6d80", "Glass", { t = 0.35 })
	g:cyl(0.2, 0.05, 0, 1.44, 0, "e8e8ee", "Metal")
	g:cyl(0.06, 0.6, 0.04, 1.62, 0, "ffffff", nil, { r = { 0, 0, -8 } })
	for i = 0, 5 do
		local a = i * 1.047
		g:ball(0.14, math.cos(a) * 0.38, 0.38, math.sin(a) * 0.38, i % 2 == 0 and "ffb01f" or "ffd84a")
	end
end
function B.burnt(g)
	plate(g, "555555")
	local r = Kit.rng(9)
	for i = 1, 9 do
		g:egg(r.range(0.25, 0.5), r.range(0.15, 0.3), r.range(0.25, 0.5), r.range(-0.35, 0.35), 0.25, r.range(-0.35, 0.35), r.pick({ "1c1715", "2b211c", "39291f" }), "Slate")
	end
end

-- ===== วัตถุดิบ =====
function B.noodles(g)
	local r = Kit.rng(3)
	for i = 1, 22 do
		g:cyl(0.07, 1.05, r.range(-0.24, 0.24), 0.1 + r.next() * 0.28, r.range(-0.2, 0.2), r.pick({ "fff3cf", "f7e4ad", "ffeec0" }), nil, { axis = "x", r = { 0, r.range(-14, 14), r.range(-5, 5) } })
	end
	g:cyl(0.62, 0.14, 0, 0.24, 0, "d64541", nil, { axis = "x" })
end
function B.shrimp(g)
	shrimp(g, -0.25, 0.14, 0, 0)
	shrimp(g, 0.25, 0.14, 0.1, 140)
	shrimp(g, 0, 0.32, -0.05, 70)
end
function B.egg(g)
	for i, p in { { -0.24, 0, 0 }, { 0.24, 0, 0.05 }, { 0, 0, -0.32 } } do
		g:egg(0.42, 0.55, 0.42, p[1], 0.27, p[3], i == 2 and "fff1dd" or "e9b98c", nil, { r = { 14 * i, 0, 10 } })
	end
end
function B.pork(g)
	for i = 0, 2 do
		g:box(0.9, 0.16, 0.62, 0, 0.1 + i * 0.17, 0, "e0726a", nil, { r = { 0, i * 11, 0 } })
		g:box(0.92, 0.17, 0.14, 0, 0.1 + i * 0.17, 0.2, "ffe3dc", nil, { r = { 0, i * 11, 0 } })
	end
end
function B.papaya(g)
	g:egg(0.62, 0.6, 1.25, 0, 0.32, 0, "5fa33c")
	g:egg(0.5, 0.48, 0.5, 0, 0.32, -0.45, "93c453")
	g:cyl(0.12, 0.2, 0, 0.32, 0.66, "6b4e2a", "Wood", { axis = "z" })
end
function B.chili(g)
	for i = 0, 6 do
		local s = g:sub("Chili", (i - 3) * 0.15, 0.14 + (i % 2) * 0.12, (i % 3 - 1) * 0.12, i * 37)
		s:egg(0.16, 0.16, 0.72, 0, 0, 0, i % 3 == 0 and "3e9b35" or "e8261c", nil, { ref = 0.08 })
		s:cyl(0.06, 0.18, 0, 0.02, -0.38, "3c7a2c", nil, { axis = "z" })
	end
end
function B.mango(g)
	g:egg(0.62, 0.55, 0.95, -0.18, 0.28, 0, "ffb21f", nil, { r = { 0, 20, 0 } })
	g:egg(0.58, 0.5, 0.9, 0.3, 0.26, 0.06, "ffc93d", nil, { r = { 0, -26, 0 } })
	g:egg(0.05, 0.04, 0.4, -0.1, 0.55, -0.42, "4fa64a", nil, { r = { 0, 50, 0 } })
end
function B.rice(g)
	g:cyl(0.85, 0.42, 0, 0.21, 0, "c99a55", "Wood")
	for i = 0, 2 do
		g:cyl(0.89, 0.05, 0, 0.08 + i * 0.14, 0, "8f6431", "Wood")
	end
	g:egg(0.78, 0.44, 0.78, 0, 0.44, 0, "fffdf6")
end
function B.tea(g)
	g:cyl(0.6, 0.72, 0, 0.36, 0, "c1361f", "Metal")
	g:cyl(0.62, 0.3, 0, 0.36, 0, "ffd9a0")
	g:cyl(0.64, 0.08, 0, 0.74, 0, "f2c14e", "Metal", { ref = 0.2 })
	g:egg(0.2, 0.04, 0.3, 0, 0.36, -0.31, "7c3a14", nil, { r = { 90, 0, 0 } })
end
function B.milk(g)
	g:cyl(0.5, 0.72, 0, 0.36, 0, "f8f8f4", "Metal")
	g:cyl(0.52, 0.32, 0, 0.36, 0, "3b77c9")
	g:cyl(0.54, 0.05, 0, 0.73, 0, "d8d8de", "Metal", { ref = 0.2 })
	g:egg(0.24, 0.24, 0.04, 0, 0.36, -0.26, "ffffff")
end

function M.build(id: string, origin: CFrame, anchored: boolean, scale: number?)
	local fn = B[id]
	if not fn then
		return nil
	end
	local g = Kit.group(nil, "Food_" .. id, origin, { anchored = anchored })
	fn(g)
	if scale and scale ~= 1 then
		for _, p in g.model:GetDescendants() do
			if p:IsA("BasePart") then
				local rel = origin:ToObjectSpace((p :: any).CFrame)
				p.Size *= scale
				p.CFrame = origin * (CFrame.new(rel.Position * scale) * (rel - rel.Position))
			end
		end
	end
	return g.model
end

return M
