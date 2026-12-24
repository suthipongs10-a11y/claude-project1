--!nonstrict
-- Kit: ชุดเครื่องมือปั้นโมเดลจาก Part ใช้ร่วมกันทั้งตอนสร้างแมพ (Lune) และตอนเล่นจริง (อาหาร/ลูกค้า)
-- หน่วยเป็น stud ทุกชิ้นวางเทียบกับ origin ของกลุ่ม หมุนเป็นองศา

local Kit = {}

local Group = {}
Group.__index = Group

local rad = math.rad

-- สีจากเลขฐานสิบหก เช่น Kit.hex("ffcc88")
function Kit.hex(s: string): Color3
	return Color3.fromRGB(tonumber(string.sub(s, 1, 2), 16) :: number, tonumber(string.sub(s, 3, 4), 16) :: number, tonumber(string.sub(s, 5, 6), 16) :: number)
end

local colorCache: { [string]: Color3 } = {}
local function toColor(c): Color3
	if type(c) == "string" then
		local v = colorCache[c]
		if not v then
			v = Kit.hex(c)
			colorCache[c] = v
		end
		return v
	end
	return c
end
Kit.color = toColor

-- สุ่มแบบกำหนด seed ได้ผลเดิมทุกครั้ง
function Kit.rng(seed: number)
	local s = (seed * 7919 + 104729) % 2147483647
	if s <= 0 then
		s = 1
	end
	local r = {}
	function r.next(): number
		s = (s * 16807) % 2147483647
		return (s - 1) / 2147483646
	end
	function r.range(a: number, b: number): number
		return a + (b - a) * r.next()
	end
	function r.int(a: number, b: number): number
		return math.min(b, a + math.floor(r.next() * (b - a + 1)))
	end
	function r.pick(list)
		return list[r.int(1, #list)]
	end
	return r
end

export type Opts = {
	r: { number }?, -- หมุน {x,y,z} องศา
	c: boolean?, -- ชนได้
	t: number?, -- ความโปร่งใส
	ref: number?, -- เงาสะท้อน
	shadow: boolean?,
	axis: string?, -- แกนของทรงกระบอก "x" | "y" | "z"
	name: string?,
}

function Kit.group(parent: Instance?, name: string, origin: CFrame?, settings)
	local model = Instance.new("Model")
	model.Name = name
	local g = setmetatable({
		model = model,
		origin = origin or CFrame.new(),
		settings = settings or { anchored = true },
	}, Group)
	if parent then
		model.Parent = parent
	end
	return g
end

function Group:sub(name: string, x: number, y: number, z: number, ry: number?, rx: number?, rz: number?)
	local cf = self.origin * CFrame.new(x, y, z) * CFrame.Angles(0, rad(ry or 0), 0)
	if rx or rz then
		cf = cf * CFrame.Angles(rad(rx or 0), 0, rad(rz or 0))
	end
	return Kit.group(self.model, name, cf, self.settings)
end

function Group:_make(size: Vector3, x, y, z, color, mat, o, extra: CFrame?, class: string?)
	o = o or {}
	local p: any = Instance.new((class or "Part") :: any)
	local cf = self.origin * CFrame.new(x, y, z)
	if o.r then
		cf = cf * CFrame.Angles(rad(o.r[1]), rad(o.r[2]), rad(o.r[3]))
	end
	if extra then
		cf = cf * extra
	end
	p.Name = o.name or "P"
	p.Size = size
	p.CFrame = cf
	p.Color = toColor(color)
	p.Material = (Enum.Material :: any)[mat or "SmoothPlastic"]
	p.Anchored = self.settings.anchored ~= false
	p.CanCollide = o.c == true
	p.CanTouch = false
	p.CanQuery = o.c == true
	p.Massless = self.settings.anchored == false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if o.t then
		p.Transparency = o.t
	end
	if o.ref then
		p.Reflectance = o.ref
	end
	-- ชิ้นเล็กไม่ต้องทอดเงา ช่วยให้มือถือลื่นขึ้น
	local shadow = o.shadow
	if shadow == nil then
		shadow = math.max(size.X, size.Y, size.Z) >= 2 and mat ~= "Neon" and (o.t or 0) < 0.4
	end
	p.CastShadow = shadow
	p.Parent = self.model
	return p
end

function Group:box(sx, sy, sz, x, y, z, color, mat, o)
	return self:_make(Vector3.new(sx, sy, sz), x, y, z, color, mat, o)
end

function Group:wedge(sx, sy, sz, x, y, z, color, mat, o)
	return self:_make(Vector3.new(sx, sy, sz), x, y, z, color, mat, o, nil, "WedgePart")
end

-- ทรงกระบอก: d = เส้นผ่านศูนย์กลาง, len = ความยาว, ตั้งตรงเป็นค่าเริ่มต้น
function Group:cyl(d, len, x, y, z, color, mat, o)
	local axis = (o and o.axis) or "y"
	local extra = nil
	if axis == "y" then
		extra = CFrame.Angles(0, 0, rad(90))
	elseif axis == "z" then
		extra = CFrame.Angles(0, rad(90), 0)
	end
	local p = self:_make(Vector3.new(len, d, d), x, y, z, color, mat, o, extra)
	p.Shape = Enum.PartType.Cylinder
	return p
end

function Group:ball(d, x, y, z, color, mat, o)
	local p = self:_make(Vector3.new(d, d, d), x, y, z, color, mat, o)
	p.Shape = Enum.PartType.Ball
	return p
end

-- ทรงรี (Part + SpecialMesh)
function Group:egg(sx, sy, sz, x, y, z, color, mat, o)
	local p = self:_make(Vector3.new(sx, sy, sz), x, y, z, color, mat, o)
	local m = Instance.new("SpecialMesh")
	m.MeshType = Enum.MeshType.Sphere
	m.Parent = p
	return p
end

-- แท่งกลมระหว่างจุดสองจุด (พิกัดในกลุ่ม) ใช้ทำสายไฟ ราว กิ่งไม้
function Group:rod(a: Vector3, b: Vector3, d, color, mat, o)
	local mid = (a + b) / 2
	local len = (b - a).Magnitude
	if len < 0.01 then
		return nil
	end
	local dir = (b - a) / len
	local up = if math.abs(dir.Y) > 0.99 then Vector3.new(1, 0, 0) else Vector3.new(0, 1, 0)
	local look = CFrame.lookAt(mid, mid + dir, up) * CFrame.Angles(0, rad(90), 0)
	o = o or {}
	local p = self:_make(Vector3.new(len, d, d), 0, 0, 0, color, mat, o)
	p.Shape = Enum.PartType.Cylinder
	p.CFrame = self.origin * look
	return p
end

-- สายหย่อนแบบโซ่ คืนตำแหน่งจุดบนสาย (ไว้แขวนหลอดไฟ)
function Group:wire(a: Vector3, b: Vector3, sag, segs, d, color): { Vector3 }
	local pts = {}
	for i = 0, segs do
		local t = i / segs
		local p = a + (b - a) * t
		table.insert(pts, Vector3.new(p.X, p.Y - sag * 4 * t * (1 - t), p.Z))
	end
	for i = 1, segs do
		self:rod(pts[i], pts[i + 1], d, color or "1b1b1f", "SmoothPlastic", { shadow = false })
	end
	return pts
end

function Kit.light(part: Instance, color, range, brightness, kind: string?, props)
	local l: any = Instance.new((kind or "PointLight") :: any)
	l.Color = toColor(color)
	l.Range = range
	l.Brightness = brightness
	l.Shadows = false
	if props then
		for k, v in props do
			l[k] = v
		end
	end
	l.Parent = part
	return l
end

-- ป้ายตัวหนังสือบนผิวของ Part
function Kit.text(part: Instance, face: string, text: string, color, o)
	o = o or {}
	local gui: any = Instance.new("SurfaceGui")
	gui.Face = (Enum.NormalId :: any)[face]
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = o.pps or 50
	gui.LightInfluence = o.glow and 0 or 0.6
	gui.Brightness = o.glow and 2 or 1
	gui.MaxDistance = o.dist or 160
	local label: any = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Text = text
	label.TextColor3 = toColor(color)
	label.TextScaled = true
	label.FontFace = Font.new("rbxasset://fonts/families/" .. (o.font or "BuilderSans") .. ".json", (Enum.FontWeight :: any)[o.weight or "Bold"], Enum.FontStyle.Normal)
	if o.stroke then
		label.TextStrokeColor3 = toColor(o.stroke)
		label.TextStrokeTransparency = 0
	end
	local pad: any = Instance.new("UIPadding")
	local px = UDim.new(o.pad or 0.06, 0)
	pad.PaddingLeft, pad.PaddingRight, pad.PaddingTop, pad.PaddingBottom = px, px, px, px
	pad.Parent = label
	label.Parent = gui
	gui.Parent = part
	return gui
end

local PARTICLES = {
	steam = { tex = "smoke_main.dds", color = "ffffff", t0 = 0.75, s0 = 0.5, s1 = 2.4, life = { 1.4, 2.4 }, rate = 7, speed = { 1.5, 2.6 }, light = 0.3 },
	smoke = { tex = "smoke_main.dds", color = "b9b4ae", t0 = 0.8, s0 = 0.8, s1 = 4, life = { 2.5, 4 }, rate = 6, speed = { 2, 3 }, light = 0.1 },
	fire = { tex = "fire_main.dds", color = "ffa347", t0 = 0.2, s0 = 0.7, s1 = 0.1, life = { 0.3, 0.6 }, rate = 22, speed = { 1.5, 2.5 }, light = 1 },
	firefly = { tex = "sparkles_main.dds", color = "e8ff8a", t0 = 0.1, s0 = 0.16, s1 = 0.1, life = { 4, 8 }, rate = 3, speed = { 0.3, 0.9 }, light = 1, spread = 180 },
	incense = { tex = "smoke_main.dds", color = "e6e3ff", t0 = 0.82, s0 = 0.08, s1 = 0.7, life = { 2, 3 }, rate = 9, speed = { 0.8, 1.1 }, light = 0.4 },
}
function Kit.particles(part: Instance, kind: string, scale: number?)
	local d = PARTICLES[kind]
	local k = scale or 1
	local e: any = Instance.new("ParticleEmitter")
	e.Name = kind
	e.Texture = "rbxasset://textures/particles/" .. d.tex
	e.Color = ColorSequence.new(toColor(d.color))
	e.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.2, d.t0),
		NumberSequenceKeypoint.new(1, 1),
	})
	e.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, d.s0 * k),
		NumberSequenceKeypoint.new(1, d.s1 * k),
	})
	e.Lifetime = NumberRange.new(d.life[1], d.life[2])
	e.Rate = d.rate
	e.Speed = NumberRange.new(d.speed[1] * k, d.speed[2] * k)
	e.LightEmission = d.light
	e.Rotation = NumberRange.new(0, 360)
	if (d :: any).spread then
		e.SpreadAngle = Vector2.new(180, 180)
	else
		e.SpreadAngle = Vector2.new(8, 8)
	end
	e.Parent = part
	return e
end

-- เชื่อมทุกชิ้นใน model เข้ากับ root (สำหรับของที่ถือ/ตัวละคร)
function Kit.weld(model: Instance, root: BasePart)
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") and p ~= root then
			local w = Instance.new("WeldConstraint")
			w.Part0 = root
			w.Part1 = p :: BasePart
			w.Parent = p
		end
	end
end

return Kit
