--!nonstrict
-- วาดลูกค้าทั้งหมดฝั่งเครื่องผู้เล่น: เดิน ยืนรอ ดีใจ โมโห หายตัว + ฟองคำสั่งซื้อ
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Npc = require(Shared:WaitForChild("NpcBuilder"))
local Config = require(Shared:WaitForChild("Config"))
local Ui = require(script.Parent:WaitForChild("Ui"))

local Customers = {}
local SLOT_X = { -11, -5.5, 0, 5.5, 11 }
local WAIT_Z, LANE_Z, EDGE_X = 19.5, 28, 80
local GROUND = 0.15
local live = {}
local folder = Instance.new("Folder")
folder.Name = "CustomerModels"
folder.Parent = workspace

local function bubble(head, headY, recipe)
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromScale(3.4, 4)
	bb.StudsOffsetWorldSpace = Vector3.new(0, headY + 1.6, 0)
	bb.AlwaysOnTop = true
	bb.MaxDistance = 90
	bb.Enabled = false
	bb.Adornee = head
	local card = Ui.new("Frame", { Size = UDim2.fromScale(1, 0.86), BackgroundColor3 = Ui.C.cream, corner = 14, stroke = Ui.C.ink }, bb)
	Ui.food(recipe, { Size = UDim2.fromScale(0.92, 0.78), Position = UDim2.fromScale(0.04, 0.02) }, card)
	local back = Ui.new("Frame", { Size = UDim2.fromScale(0.84, 0.12), Position = UDim2.fromScale(0.08, 0.82), BackgroundColor3 = Ui.C.ink, corner = 6 }, card)
	local bar = Ui.new("Frame", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Ui.C.green, corner = 6 }, back)
	bb.Parent = head
	return bb, bar
end

local function add(cfg)
	local ghost = cfg:GetAttribute("Ghost")
	local look = { seed = cfg:GetAttribute("Seed"), ghost = ghost ~= "" and ghost or nil, disguised = cfg:GetAttribute("Disguised") }
	local model, headY, floats = Npc.build(look, CFrame.new(), false)
	local root, joints = Npc.rig(model, CFrame.new())
	model.Parent = folder
	local bb, bar = bubble(root, headY, cfg:GetAttribute("Recipe"))
	live[cfg] = {
		model = model,
		root = root,
		joints = joints,
		floats = floats,
		bb = bb,
		bar = bar,
		x = SLOT_X[cfg:GetAttribute("Slot")],
		from = cfg:GetAttribute("From"),
		phase = (look.seed % 100) / 10,
		yaw = 0,
	}
end
local function remove(cfg)
	local c = live[cfg]
	if c then
		c.model:Destroy()
		live[cfg] = nil
	end
end

-- เส้นทาง: ซุ้มประตู → เลนกลางถนน → หน้าเคาน์เตอร์ (t 0..1)
local function path(c, t)
	local start = Vector3.new(c.from * EDGE_X, GROUND, LANE_Z)
	local turn = Vector3.new(c.x, GROUND, LANE_Z)
	local stop = Vector3.new(c.x, GROUND, WAIT_Z)
	if t < 0.86 then
		local k = t / 0.86
		return start:Lerp(turn, k), Vector3.new(-c.from, 0, 0)
	end
	return turn:Lerp(stop, (t - 0.86) / 0.14), Vector3.new(0, 0, -1)
end

local function pose(c, name, rx, rz)
	local j = c.joints[name]
	if j then
		j.motor.C0 = j.base * CFrame.Angles(rx, 0, rz or 0)
	end
end

local function update()
	local now = workspace:GetServerTimeNow()
	local clock = os.clock()
	for cfg, c in live do
		local arrive = cfg:GetAttribute("ArriveAt")
		local leaving = cfg:GetAttribute("Leaving")
		local pos, dir, walk = nil, Vector3.new(0, 0, -1), false
		local lift, spin, shake = 0, 0, 0
		if leaving == "" then
			local t = math.clamp(1 - (arrive - now) / Config.WalkTime, 0, 1)
			pos, dir = path(c, t)
			walk = t < 1
			c.bb.Enabled = not walk
			if not walk then
				local left = math.clamp((cfg:GetAttribute("Deadline") - now) / cfg:GetAttribute("Patience"), 0, 1)
				c.bar.Size = UDim2.fromScale(left, 1)
				c.bar.BackgroundColor3 = if left > 0.5 then Ui.C.green elseif left > 0.25 then Ui.C.gold else Ui.C.red
				if left < 0.25 then
					shake = math.sin(clock * 30) * 0.05
				end
			end
		else
			c.bb.Enabled = false
			local t = now - cfg:GetAttribute("LeaveAt")
			if leaving == "vanish" then
				pos = path(c, 1)
				lift, spin = t * t * 4, t * 9
			elseif leaving == "haunt" then
				pos = path(c, 1)
				pos += Vector3.new(0, 0, -math.min(t * 9, 5))
				lift, shake = math.min(t * 5, 3) + math.max(0, t - 1.6) ^ 2 * 14, math.sin(clock * 50) * 0.2
			else
				local wait = if leaving == "happy" then 1 else 0.2
				local k = math.max(0, t - wait) / (Config.WalkTime * (leaving == "angry" and 0.7 or 1))
				pos, dir = path(c, math.clamp(1 - k, 0, 1))
				dir = -dir
				walk = t > wait
				if not walk then
					dir = Vector3.new(0, 0, -1)
					lift = math.abs(math.sin(t * 9)) * 0.8
				end
			end
		end
		local bob = 0
		if c.floats then
			bob = 0.9 + math.sin(clock * 2 + c.phase) * 0.22
		elseif walk then
			bob = math.abs(math.sin(clock * 9 + c.phase)) * 0.16
		end
		local target = math.atan2(-dir.X, -dir.Z)
		local diff = (target - c.yaw + math.pi) % (2 * math.pi) - math.pi
		c.yaw += diff * 0.18
		c.root.CFrame = CFrame.new(pos + Vector3.new(shake, bob + lift, 0)) * CFrame.Angles(0, c.yaw + spin, 0)
		local swing = walk and math.sin(clock * 9 + c.phase) * 0.7 or 0
		if c.floats then
			swing *= 0.15
		end
		pose(c, "LegL", swing)
		pose(c, "LegR", -swing)
		if leaving == "haunt" or leaving == "happy" and not walk then
			pose(c, "ArmL", 2.7, -0.3)
			pose(c, "ArmR", 2.7, 0.3)
		else
			local idle = math.sin(clock * 1.6 + c.phase) * 0.05
			pose(c, "ArmL", -swing * 0.8, -0.05 - idle)
			pose(c, "ArmR", swing * 0.8, 0.05 + idle)
		end
		pose(c, "Head", math.sin(clock * 1.1 + c.phase) * 0.06, math.sin(clock * 0.7 + c.phase) * 0.07)
	end
end

function Customers.start(source)
	source.ChildAdded:Connect(add)
	source.ChildRemoved:Connect(remove)
	for _, c in source:GetChildren() do
		add(c)
	end
	RunService.RenderStepped:Connect(update)
end
function Customers.position(slot)
	return Vector3.new(SLOT_X[slot], GROUND + 6, WAIT_Z)
end

return Customers
