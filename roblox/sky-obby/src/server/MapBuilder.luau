--!strict
-- สร้างแมพทั้งหมดด้วยโค้ด: ล็อบบี้ -> ด่าน 1..N -> เส้นชัย เรียงไปทางแกน +Z
local CollectionService = game:GetService("CollectionService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)

local MapBuilder = {}

local KILL_TAG = "Kill"
local PAD_SIZE = 14

type StageFn = (folder: Instance, start: Vector3, rng: Random, d: number) -> Vector3

-- สร้าง Part ที่ "ผิวบน" อยู่ที่ topCenter
local function platform(parent: Instance, topCenter: Vector3, size: Vector3, color: Color3, material: Enum.Material?): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.Size = size
	p.Position = topCenter - Vector3.new(0, size.Y / 2, 0)
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

local function killPart(parent: Instance, topCenter: Vector3, size: Vector3): Part
	local p = platform(parent, topCenter, size, Color3.fromRGB(255, 60, 30), Enum.Material.Neon)
	CollectionService:AddTag(p, KILL_TAG)
	return p
end

local STAGES: { [string]: StageFn } = {}

-- กระโดดข้ามแท่น
function STAGES.Jumps(folder, start, rng, d)
	local gap = 4 + 2.5 * d
	local size = 6 - 2 * d
	local y, z = start.Y, start.Z
	for _ = 1, 6 do
		y += rng:NextNumber(-1, 1)
		z += gap + size / 2
		local x = start.X + rng:NextNumber(-2.5, 2.5)
		platform(folder, Vector3.new(x, y, z), Vector3.new(size, 1, size), Color3.fromRGB(90, 170, 255))
		z += size / 2
	end
	return Vector3.new(start.X, y, z + gap)
end

-- ทุ่งลาวา เหยียบหินข้าม
function STAGES.Lava(folder, start, rng, d)
	local gap = 3 + 2.5 * d
	local count = 7
	local length = count * (4 + gap) + gap
	killPart(folder, Vector3.new(start.X, start.Y - 3, start.Z + length / 2), Vector3.new(24, 1, length))
	local z = start.Z
	for i = 1, count do
		z += gap + 2
		local side = if i % 2 == 0 then 1 else -1
		local x = start.X + side * rng:NextNumber(0.5, 3)
		platform(folder, Vector3.new(x, start.Y, z), Vector3.new(4, 4, 4), Color3.fromRGB(80, 80, 90), Enum.Material.Slate)
		z += 2
	end
	return Vector3.new(start.X, start.Y, start.Z + length)
end

-- คานแคบซิกแซก
function STAGES.Beam(folder, start, _rng, d)
	local w = 2 - 0.8 * d
	local points = {
		Vector3.new(0, 0, 0),
		Vector3.new(0, 0, 10),
		Vector3.new(4, 0, 10),
		Vector3.new(4, 0, 22),
		Vector3.new(-4, 0, 22),
		Vector3.new(-4, 0, 34),
		Vector3.new(0, 0, 34),
		Vector3.new(0, 0, 42),
	}
	for i = 1, #points - 1 do
		local a, b = start + points[i], start + points[i + 1]
		local size = Vector3.new(math.abs(b.X - a.X) + w, 1, math.abs(b.Z - a.Z) + w)
		platform(folder, (a + b) / 2, size, Color3.fromRGB(240, 200, 90), Enum.Material.Wood)
	end
	return start + points[#points]
end

-- ไม้กวาดหมุน ต้องกระโดดข้าม
function STAGES.Spinner(folder, start, _rng, d)
	local length = 48
	platform(folder, start + Vector3.new(0, 0, length / 2), Vector3.new(12, 1, length), Color3.fromRGB(120, 200, 140))
	for i = 1, 3 do
		local center = start + Vector3.new(0, 1, -4 + i * 14)
		local post = platform(folder, center + Vector3.new(0, 1, 0), Vector3.new(2, 2, 2), Color3.fromRGB(60, 60, 60), Enum.Material.Metal)

		local bar = Instance.new("Part")
		bar.Size = Vector3.new(11, 1, 1)
		bar.Position = center
		bar.Color = Color3.fromRGB(255, 60, 30)
		bar.Material = Enum.Material.Neon
		bar.CanCollide = false
		bar.Anchored = false
		CollectionService:AddTag(bar, KILL_TAG)

		-- แกนหมุนของ Hinge คือแกน X ของ Attachment -> หมุนให้ชี้ขึ้น
		local up = CFrame.Angles(0, 0, math.rad(90))
		local a0 = Instance.new("Attachment")
		a0.CFrame = up
		a0.Parent = post
		local a1 = Instance.new("Attachment")
		a1.CFrame = up
		a1.Parent = bar

		local hinge = Instance.new("HingeConstraint")
		hinge.ActuatorType = Enum.ActuatorType.Motor
		hinge.MotorMaxTorque = math.huge
		hinge.AngularVelocity = (1.5 + 1.5 * d) * (if i % 2 == 0 then -1 else 1)
		hinge.Attachment0 = a0
		hinge.Attachment1 = a1
		hinge.Parent = post

		bar.Parent = folder
		-- ให้เซิร์ฟเวอร์คุมฟิสิกส์ของไม้กวาด (จะสำเร็จเมื่ออยู่ใน Workspace แล้ว)
		task.defer(function()
			pcall(function()
				bar:SetNetworkOwner(nil)
			end)
		end)
	end
	return start + Vector3.new(0, 0, length)
end

-- แท่นหายตัวเป็นจังหวะ
function STAGES.Disappear(folder, start, _rng, d)
	local gap, size = 3, 6
	local parts: { Part } = {}
	local z = start.Z
	for i = 1, 6 do
		z += gap + size / 2
		parts[i] = platform(folder, Vector3.new(start.X, start.Y, z), Vector3.new(size, 1, size), Color3.fromRGB(200, 120, 255))
		z += size / 2
	end

	local solidTime = 2.4 - 0.8 * d
	local warnTime = 0.8
	local goneTime = 1.4
	local period = solidTime + warnTime + goneTime
	local states = table.create(#parts, "")
	task.spawn(function()
		while folder.Parent do
			local now = os.clock()
			for i, p in parts do
				local t = (now + i * 0.7) % period
				local state = if t < solidTime then "solid" elseif t < solidTime + warnTime then "warn" else "gone"
				if states[i] ~= state then
					states[i] = state
					p.CanCollide = state ~= "gone"
					p.Transparency = if state == "solid" then 0 elseif state == "warn" then 0.5 else 0.9
				end
			end
			task.wait(0.1)
		end
	end)
	return Vector3.new(start.X, start.Y, z + gap)
end

-- ปีนโครงเหล็ก
function STAGES.Truss(folder, start, _rng, d)
	local h = math.floor(14 + 6 * d)
	platform(folder, start + Vector3.new(0, 0, 4), Vector3.new(10, 1, 8), Color3.fromRGB(150, 150, 160))
	local truss = Instance.new("TrussPart")
	truss.Anchored = true
	truss.Size = Vector3.new(2, h, 2)
	truss.Position = start + Vector3.new(0, h / 2, 7)
	truss.Color = Color3.fromRGB(230, 230, 60)
	truss.Parent = folder
	platform(folder, start + Vector3.new(0, h, 12), Vector3.new(10, 1, 8), Color3.fromRGB(150, 150, 160))
	return start + Vector3.new(0, h, 16)
end

-- สายพานไหลย้อน + สิ่งกีดขวาง
function STAGES.Conveyor(folder, start, _rng, d)
	local length = 44
	local belt = platform(folder, start + Vector3.new(0, 0, length / 2), Vector3.new(10, 1, length), Color3.fromRGB(40, 40, 45), Enum.Material.DiamondPlate)
	belt.AssemblyLinearVelocity = Vector3.new(0, 0, -(6 + 5 * d))
	for i = 1, 4 do
		local side = if i % 2 == 0 then 2.5 else -2.5
		killPart(folder, start + Vector3.new(side, 2, i * 9), Vector3.new(5, 2, 2))
	end
	return start + Vector3.new(0, 0, length)
end

export type Map = {
	pads: { [number]: BasePart }, -- pads[0] = ล็อบบี้, pads[N] = เส้นชัย
	stageCount: number,
}

function MapBuilder.build(): Map
	local rng = Random.new(Config.SEED)
	local root = Instance.new("Folder")
	root.Name = "Map"
	root.Parent = workspace

	local n = Config.STAGE_COUNT
	local pads: { [number]: BasePart } = {}

	-- ล็อบบี้
	local lobbyTop = Vector3.new(0, Config.BASE_HEIGHT, 0)
	local lobby = platform(root, lobbyTop, Vector3.new(30, 1, 30), Color3.fromRGB(245, 245, 245))
	lobby.Name = "Pad0"
	pads[0] = lobby
	local spawn = Instance.new("SpawnLocation")
	spawn.Anchored = true
	spawn.Size = Vector3.new(8, 1, 8)
	spawn.Position = lobbyTop + Vector3.new(0, 0.5, -6)
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.TopSurface = Enum.SurfaceType.Smooth
	spawn.Parent = root

	local edge = lobbyTop + Vector3.new(0, 0, 15)
	for i = 1, n do
		local d = if n > 1 then (i - 1) / (n - 1) else 0
		local kind = Config.STAGE_ORDER[(i - 1) % #Config.STAGE_ORDER + 1]
		local folder = Instance.new("Folder")
		folder.Name = string.format("Stage%02d_%s", i, kind)
		folder.Parent = root
		edge = STAGES[kind](folder, edge, rng, d)

		local isFinish = i == n
		local color = if isFinish then Color3.fromRGB(255, 215, 0) else Color3.fromHSV(i / n * 0.8, 0.6, 1)
		local pad = platform(root, edge + Vector3.new(0, 0, PAD_SIZE / 2), Vector3.new(PAD_SIZE, 1, PAD_SIZE), color, Enum.Material.Neon)
		pad.Name = "Pad" .. i
		pads[i] = pad
		edge += Vector3.new(0, 0, PAD_SIZE)
	end

	return { pads = pads, stageCount = n }
end

MapBuilder.KILL_TAG = KILL_TAG

return MapBuilder
