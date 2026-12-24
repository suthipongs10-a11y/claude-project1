--!nonstrict
-- ปั้นลูกค้าและผี หันหน้าไป -Z ยืนที่ระดับ origin
local Kit = require("./Kit")
local N = {}

local SKIN = { "ffe0c2", "f5c9a0", "e0a878", "b97b4f", "8a5636", "5f3a26" }
local SHIRT = { "e8503a", "3b77c9", "f0b941", "5a9e4b", "8a4fbf", "ff8fb3", "2a9c9d", "f7ecd2", "33363d", "ff9a3d" }
local PANTS = { "2f3a55", "4a4038", "6b7078", "7a5c3e", "1f2430", "8a7a5c" }
local HAIR = { "1b1512", "2b1d14", "4a2f1d", "8a5a2b", "c98f4a", "5a5a60" }
local GOLD = "f0b941"

-- กลุ่มแขนขา: pivot = จุดหมุน
local function limb(g, name, x, y, z)
	local s = g:sub(name, x, y, z)
	local p = s:box(0.1, 0.1, 0.1, 0, 0, 0, "ffffff", nil, { t = 1, name = "Pivot", shadow = false })
	return s, p
end

local function face(h, eye, kind, r)
	for _, x in { -0.24, 0.24 } do
		if kind == "glow" then
			h:egg(0.2, 0.24, 0.1, x, 0.5, -0.56, "ff5a4a", "Neon")
		else
			h:egg(0.22, 0.28, 0.1, x, 0.5, -0.55, "ffffff")
			h:egg(0.14, 0.19, 0.08, x, 0.49, -0.6, eye)
			h:ball(0.05, x + 0.03, 0.54, -0.645, "ffffff")
		end
		h:box(0.24, 0.05, 0.06, x, 0.73, -0.56, "2b1d14", nil, { r = { 0, 0, x > 0 and -8 or 8 } })
	end
	h:egg(0.12, 0.12, 0.14, 0, 0.36, -0.6, r.skinDark)
	h:egg(0.3, 0.09, 0.06, 0, 0.18, -0.55, "a8483f")
end

local hair = {}
function hair.short(h, c)
	h:egg(1.26, 0.8, 1.26, 0, 0.86, 0.06, c)
	for i = -2, 2 do
		h:egg(0.34, 0.24, 0.3, i * 0.2, 0.92, -0.5, c, nil, { r = { 30, 0, i * 8 } })
	end
end
function hair.long(h, c)
	h:egg(1.3, 0.86, 1.3, 0, 0.82, 0.08, c)
	h:egg(1.2, 1.9, 0.5, 0, -0.05, 0.46, c)
	for _, x in { -0.56, 0.56 } do
		h:egg(0.28, 1.5, 0.5, x, 0.1, 0.05, c)
	end
end
function hair.bun(h, c)
	h:egg(1.26, 0.8, 1.28, 0, 0.84, 0.08, c)
	h:ball(0.6, 0, 1.4, 0.2, c)
	h:cyl(0.42, 0.1, 0, 1.18, 0.16, "ff5d8f")
end
function hair.cap(h, c, col)
	h:egg(1.24, 0.5, 1.24, 0, 0.62, 0.12, c)
	h:egg(1.32, 0.82, 1.34, 0, 0.9, 0.02, col)
	h:box(1, 0.08, 0.7, 0, 0.84, -0.78, col, nil, { r = { -6, 0, 0 } })
	h:ball(0.14, 0, 1.31, 0.02, "ffffff")
end
function hair.pony(h, c)
	h:egg(1.26, 0.84, 1.28, 0, 0.84, 0.06, c)
	h:egg(0.42, 1.3, 0.42, 0, 0.5, 0.84, c, nil, { r = { -18, 0, 0 } })
	h:ball(0.26, 0, 1, 0.66, "4fc3ff")
end

local function human(g, look)
	local r = Kit.rng(look.seed + 1)
	local skin = look.skin or r.pick(SKIN)
	local shirt, pants, hc = r.pick(SHIRT), r.pick(PANTS), r.pick(HAIR)
	local tell = look.tell
	local info = { skinDark = "c98a66" }
	-- ขา
	for _, x in { -0.42, 0.42 } do
		local l = limb(g, x < 0 and "LegL" or "LegR", x, 2, 0)
		if tell == "float" then
			-- ไม่มีเท้า จางหายเป็นควัน
			l:egg(0.74, 1.1, 0.74, 0, -0.35, 0, pants, nil, { t = 0.25 })
			l:egg(0.5, 0.9, 0.5, 0, -0.95, 0, pants, nil, { t = 0.65 })
		else
			l:cyl(0.74, 1.5, 0, -0.75, 0, pants, "Fabric")
			l:cyl(0.78, 0.14, 0, -1.48, 0, pants, "Fabric")
			local flip = tell == "feet" and -1 or 1
			l:egg(0.62, 0.5, 1.15, 0, -1.76, -0.2 * flip, r.pick({ "f4f4f4", "2b2b30", "d8402f" }))
			l:box(0.6, 0.12, 1.05, 0, -1.94, -0.2 * flip, "ffffff")
			l:box(0.3, 0.05, 0.3, 0, -1.5, -0.42 * flip, "ffffff", nil, { r = { 20 * flip, 0, 0 } })
		end
	end
	-- ลำตัว
	local t = limb(g, "Torso", 0, 2, 0)
	-- หน้าตัดมนสองข้าง ไม่เป็นกล่องแข็ง
	local function band(w, h, d, y, color, mat)
		t:box(w - d, h, d, 0, y, 0, color, mat)
		for _, x in { -(w - d) / 2, (w - d) / 2 } do
			t:cyl(d, h, x, y, 0, color, mat)
		end
	end
	band(1.72, 0.4, 0.94, 0.08, pants, "Fabric")
	band(1.8, 0.16, 1, 0.28, "3a2a1c")
	t:box(0.26, 0.2, 0.06, 0, 0.28, -0.51, GOLD, "Metal")
	band(1.84, 1.4, 1, 1.05, shirt, "Fabric")
	t:cyl(1, 0.84, 0, 1.72, 0, shirt, "Fabric", { axis = "x" }) -- ไหล่มน
	for _, x in { -0.42, 0.42 } do
		t:ball(1, x, 1.72, 0, shirt, "Fabric")
	end
	t:cyl(0.6, 0.3, 0, 2.2, 0, skin)
	t:cyl(0.78, 0.12, 0, 2.1, 0, shirt, "Fabric")
	local style = r.int(1, 4)
	if style == 1 then -- ลายทาง
		for i = 0, 2 do
			band(1.88, 0.14, 1.04, 0.62 + i * 0.42, "ffffff", "Fabric")
		end
	elseif style == 2 then -- เป้ + กล้อง
		t:box(1.3, 1.5, 0.6, 0, 1.2, 0.82, r.pick(SHIRT), "Fabric")
		t:box(0.9, 0.6, 0.2, 0, 0.9, 1.14, "2b2b30", "Fabric")
		for _, x in { -0.5, 0.5 } do
			t:box(0.18, 1.5, 0.08, x, 1.25, -0.6, "2b2b30")
		end
		t:box(0.62, 0.42, 0.3, 0, 0.9, -0.72, "2b2b30")
		t:cyl(0.32, 0.26, 0, 0.9, -0.94, "8a8f98", "Metal", { axis = "z" })
	elseif style == 3 then -- ผ้าพันคอ/ป้ายตลาด
		t:cyl(1, 0.3, 0, 2.02, 0, r.pick(SHIRT), "Fabric")
		t:box(0.3, 1, 0.12, 0.3, 1.5, -0.62, r.pick(SHIRT), "Fabric")
	else -- ลายดอก
		for i = 0, 6 do
			t:egg(0.26, 0.26, 0.08, -0.55 + (i % 3) * 0.55, 0.55 + (i // 3) * 0.5, -0.5, i % 2 == 0 and "fff3d6" or "ffd84a")
		end
	end
	-- แขน
	local long = tell == "arms" and 1.9 or 1
	for _, x in { -1.14, 1.14 } do
		local a = limb(g, x < 0 and "ArmL" or "ArmR", x, 3.72, 0)
		a:egg(0.62, 0.9, 0.62, 0, -0.18, 0, shirt, "Fabric")
		a:cyl(0.42, 1.3 * long, 0, -0.35 - 0.6 * long, 0, skin)
		a:egg(0.46, 0.5 * (long > 1 and 1.5 or 1), 0.46, 0, -0.55 - 1.2 * long, 0, skin)
		if r.next() > 0.6 then
			a:cyl(0.48, 0.12, 0, -0.35 - 1.05 * long, 0, GOLD, "Metal")
		end
	end
	-- หัว
	local h = limb(g, "Head", 0, 4.3, 0)
	h:egg(1.16, 1.24, 1.14, 0, 0.5, 0, skin)
	for _, x in { -0.58, 0.58 } do
		h:egg(0.16, 0.3, 0.24, x, 0.45, 0.02, skin)
	end
	face(h, r.pick({ "3a2418", "2b4a6b", "3f6b3a" }), tell == "eyes" and "glow" or nil, info)
	if tell == "feet" then -- เคาน์เตอร์บังเท้า จึงมีเครื่องประดับหูทองของนางรำให้เห็นจากในครัวด้วย
		for _, x in { -0.62, 0.62 } do
			h:egg(0.14, 0.85, 0.42, x, 0.85, 0, GOLD, "Metal", { r = { 0, 0, x > 0 and -14 or 14 } })
			h:ball(0.16, x * 1.05, 0.18, -0.05, "ff6b7a", "Neon")
		end
	end
	local hs = r.pick({ "short", "long", "bun", "cap", "pony" });
	(hair :: any)[hs](h, hc, r.pick(SHIRT))
	if r.next() > 0.72 and tell ~= "eyes" then -- แว่น
		for _, x in { -0.24, 0.24 } do
			h:cyl(0.4, 0.06, x, 0.5, -0.64, "2b2b30", nil, { axis = "z" })
			h:cyl(0.32, 0.07, x, 0.5, -0.65, "bfe6f2", "Glass", { axis = "z", t = 0.4 })
		end
		h:box(0.14, 0.05, 0.05, 0, 0.5, -0.66, "2b2b30")
	end
end

-- ชุดไทยใช้ร่วมกันของนางตานี/นางรำ
local function thaiDress(g, skin, sash, skirt, float)
	local t = limb(g, "Torso", 0, 2, 0)
	t:egg(1.5, 1.9, 1.05, 0, 1.2, 0, skin)
	t:box(1.4, 0.7, 0.98, 0, 1.35, 0, sash, "Fabric")
	t:box(0.5, 2.1, 0.12, 0.1, 1.3, -0.54, sash, "Fabric", { r = { 0, 0, 38 } })
	t:box(0.5, 2.6, 0.1, -0.5, 0.7, 0.55, sash, "Fabric", { r = { 0, 0, 6 } })
	t:cyl(1.5, 0.26, 0, 0.5, 0, GOLD, "Metal", { ref = 0.2 })
	for i = 0, 5 do
		t:ball(0.16, -0.5 + i * 0.2, 0.5, -0.74, i % 2 == 0 and "ff3b55" or "4fe0c0", "Neon")
	end
	for i = 0, if float then 5 else 3 do -- กระโปรงบานเป็นชั้น (นางรำสั้นกว่า ให้เห็นเท้า)
		local d = 1.5 + i * 0.12
		t:cyl(d, 0.42, 0, 0.2 - i * 0.38, 0, i % 2 == 0 and skirt or GOLD, "Fabric", { t = float and math.max(0, i * 0.16 - 0.1) or 0 })
	end
	t:cyl(0.44, 0.4, 0, 2.2, 0, skin)
	t:cyl(0.95, 0.12, 0, 2, 0, GOLD, "Metal", { ref = 0.2 })
	for _, x in { -0.95, 0.95 } do
		local a = limb(g, x < 0 and "ArmL" or "ArmR", x, 3.7, 0)
		a:cyl(0.36, 1.7, 0, -0.85, 0, skin)
		a:cyl(0.46, 0.18, 0, -0.5, 0, GOLD, "Metal", { ref = 0.2 })
		a:cyl(0.42, 0.14, 0, -1.5, 0, GOLD, "Metal", { ref = 0.2 })
		a:egg(0.36, 0.44, 0.3, 0, -1.85, 0, skin)
	end
end

local ghosts = {}
function ghosts.tani(g)
	local skin = "a9dba0"
	thaiDress(g, skin, "2f8f4a", "57b04a", true)
	local h = limb(g, "Head", 0, 4.3, 0)
	h:egg(1.1, 1.2, 1.08, 0, 0.5, 0, skin)
	face(h, "1f5a2a", nil, { skinDark = "86bd80" })
	hair.long(h, "10180f")
	h:egg(1, 2.6, 0.42, 0, -0.8, 0.55, "10180f")
	for i = 0, 2 do -- ดอกไม้/ใบตองทัดหู
		h:egg(0.3, 0.7, 0.12, 0.6, 0.95 + i * 0.1, -0.1, "57b04a", nil, { r = { 0, 0, -30 - i * 28 } })
	end
	h:egg(0.34, 0.34, 0.24, 0.6, 0.8, -0.25, "ffd84a")
	local glow = h:box(0.1, 0.1, 0.1, 0, -1.5, 0, skin, nil, { t = 1 })
	Kit.light(glow, "8dff8a", 10, 1)
end
function ghosts.ram(g)
	local skin = "fff0e0"
	thaiDress(g, skin, "c0392b", "8a2f6b", false)
	for _, x in { -0.35, 0.35 } do
		local l = limb(g, x < 0 and "LegL" or "LegR", x, 1, 0)
		l:cyl(0.4, 0.8, 0, -0.45, 0, skin)
		l:egg(0.42, 0.34, 0.95, 0, -0.84, 0.2, skin) -- เท้ากลับหลัง
		l:cyl(0.5, 0.12, 0, -0.55, 0, GOLD, "Metal")
	end
	local h = limb(g, "Head", 0, 4.3, 0)
	h:egg(1.1, 1.2, 1.08, 0, 0.5, 0, skin)
	face(h, "5a1a3a", nil, { skinDark = "e8c8b8" })
	hair.short(h, "1b1512")
	for i = 0, 7 do -- ชฎา
		h:cyl(1.2 - i * 0.14, 0.24, 0, 1.12 + i * 0.22, 0.05, i % 2 == 0 and GOLD or "ffd878", "Metal", { ref = 0.25 })
	end
	h:cyl(0.12, 0.8, 0, 3.1, 0.05, GOLD, "Metal")
	for _, x in { -0.66, 0.66 } do
		h:egg(0.12, 0.8, 0.4, x, 0.9, 0, GOLD, "Metal", { r = { 0, 0, x > 0 and -14 or 14 } })
		h:ball(0.16, x, 0.2, -0.1, "ff3b55", "Neon")
	end
end
function ghosts.pret(g)
	local skin = "8f8a7c"
	for _, x in { -0.4, 0.4 } do
		local l = limb(g, x < 0 and "LegL" or "LegR", x, 4.2, 0)
		l:cyl(0.42, 4, 0, -2, 0, skin)
		l:ball(0.56, 0, -2, 0, skin)
		l:egg(0.6, 0.4, 1.3, 0, -4, -0.25, skin)
	end
	local t = limb(g, "Torso", 0, 4.2, 0)
	t:egg(1.5, 2.8, 1, 0, 1.2, 0, skin)
	t:cyl(1.3, 0.9, 0, 0.1, 0, "c77b3a", "Fabric")
	t:box(0.5, 1.2, 0.1, 0, -0.5, -0.6, "c77b3a", "Fabric")
	for i = 0, 3 do
		t:box(1, 0.08, 0.1, 0, 1 + i * 0.32, -0.48, "6f6a5e")
	end
	t:cyl(0.36, 1.7, 0, 3.1, 0, skin)
	for _, x in { -0.95, 0.95 } do
		local a = limb(g, x < 0 and "ArmL" or "ArmR", x, 6.5, 0)
		a:cyl(0.32, 4, 0, -2, 0, skin)
		a:egg(0.95, 1.2, 0.3, 0, -4.4, 0, skin) -- มือเท่าใบลาน
		for f = -1, 1 do
			a:egg(0.22, 0.8, 0.22, f * 0.3, -5.1, 0, skin)
		end
	end
	local h = limb(g, "Head", 0, 8, 0)
	h:egg(1.1, 1.4, 1.1, 0, 0.5, 0, skin)
	for _, x in { -0.25, 0.25 } do
		h:ball(0.36, x, 0.62, -0.42, "2a2822")
		h:ball(0.15, x, 0.62, -0.58, "ffe27a", "Neon")
	end
	h:ball(0.1, 0, 0.12, -0.53, "2a1a16") -- ปากเท่ารูเข็ม
	for i = 0, 5 do
		h:rod(Vector3.new(-0.4 + i * 0.16, 1.1, 0), Vector3.new(-0.7 + i * 0.28, 1.7, 0.2), 0.06, "2b2822")
	end
end
function ghosts.kid(g)
	local skin = "e6f2ff"
	for _, x in { -0.3, 0.3 } do
		local l = limb(g, x < 0 and "LegL" or "LegR", x, 1.3, 0)
		l:egg(0.55, 0.9, 0.55, 0, -0.35, 0, "d8402f", "Fabric", { t = 0.1 })
		l:egg(0.4, 0.8, 0.4, 0, -0.85, 0, skin, nil, { t = 0.45 })
	end
	local t = limb(g, "Torso", 0, 1.3, 0)
	t:egg(1.4, 1.5, 1, 0, 0.75, 0, skin, nil, { t = 0.12 })
	t:cyl(1.2, 0.5, 0, 0.15, 0, "d8402f", "Fabric")
	t:cyl(0.9, 0.12, 0, 1.4, 0, GOLD, "Metal", { ref = 0.2 })
	t:egg(0.3, 0.36, 0.1, 0, 1.15, -0.48, GOLD, "Metal")
	for _, x in { -0.8, 0.8 } do
		local a = limb(g, x < 0 and "ArmL" or "ArmR", x, 2.4, 0)
		a:cyl(0.32, 1, 0, -0.5, 0, skin, nil, { t = 0.12 })
		a:cyl(0.4, 0.12, 0, -0.85, 0, GOLD, "Metal")
		a:ball(0.38, 0, -1.1, 0, skin, nil, { t = 0.12 })
	end
	local h = limb(g, "Head", 0, 2.75, 0)
	h:egg(1.4, 1.35, 1.3, 0, 0.55, 0, skin, nil, { t = 0.05 })
	for _, x in { -0.3, 0.3 } do
		h:egg(0.34, 0.42, 0.12, x, 0.52, -0.6, "1b2a4a")
		h:ball(0.12, x + 0.05, 0.6, -0.66, "9fe8ff", "Neon")
		h:egg(0.26, 0.14, 0.06, x * 1.5, 0.28, -0.58, "ffb3c8")
	end
	h:egg(0.26, 0.12, 0.06, 0, 0.2, -0.62, "a8483f")
	h:egg(0.7, 0.4, 0.7, 0, 1.16, 0, "1b1512") -- ผมจุก
	h:ball(0.46, 0, 1.52, 0, "1b1512")
	h:cyl(0.4, 0.12, 0, 1.34, 0, "ff5d8f")
	h:rod(Vector3.new(0, 1.5, 0), Vector3.new(0.5, 1.8, 0), 0.06, GOLD, "Metal")
	local glow = t:box(0.1, 0.1, 0.1, 0, 0.6, 0, skin, nil, { t = 1 })
	Kit.light(glow, "9fd8ff", 11, 1.2)
end

N.TELL = { tani = "float", ram = "feet", pret = "arms", kid = "eyes" }

-- look = { seed, ghost?, disguised? } คืน model, ความสูงหัว, ลอยไหม
function N.build(look, origin: CFrame, anchored: boolean)
	local g = Kit.group(nil, "Customer", origin, { anchored = anchored })
	local headY, floats = 5.6, false
	if look.ghost and not look.disguised then
		ghosts[look.ghost](g)
		headY = ({ pret = 9.6, kid = 4.6, ram = 7.6 })[look.ghost] or 5.8
		floats = look.ghost == "tani" or look.ghost == "kid"
	else
		local tell = look.ghost and N.TELL[look.ghost] or nil
		human(g, { seed = look.seed, tell = tell })
		floats = tell == "float"
	end
	return g.model, headY, floats
end

-- ต่อข้อต่อให้ขยับได้ (ใช้ในเกมจริง) คืนตาราง motor ตามชื่อแขนขา
function N.rig(model: Model, origin: CFrame)
	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.new(1, 1, 1)
	root.Transparency = 1
	root.CanCollide, root.CanTouch, root.CanQuery = false, false, false
	root.Anchored = true
	root.CFrame = origin
	root.Parent = model
	local joints = {}
	for _, l in model:GetChildren() do
		if l:IsA("Model") then
			local pivot = l:FindFirstChild("Pivot") :: BasePart
			Kit.weld(l, pivot)
			local m = Instance.new("Motor6D")
			m.Part0 = root
			m.Part1 = pivot
			m.C0 = origin:ToObjectSpace(pivot.CFrame)
			m.Parent = root
			joints[l.Name] = { motor = m, base = m.C0 }
		end
	end
	model.PrimaryPart = root
	return root, joints
end

return N
