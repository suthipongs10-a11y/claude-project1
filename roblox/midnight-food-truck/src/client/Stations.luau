--!nonstrict
-- โชว์วัตถุดิบบนเตา แถบเวลา และเตือนก่อนไหม้
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Food = require(Shared:WaitForChild("FoodModels"))
local Config = require(Shared:WaitForChild("Config"))
local Ui = require(script.Parent:WaitForChild("Ui"))
local Stations = {}

local HEIGHT = { wok = 0.05, grill = -0.35, mortar = 0.65, drink = -0.75, plate = -1.15 }
local views = {}

local function clear(v)
	for _, m in v.models do
		m:Destroy()
	end
	v.models = {}
end
local function redraw(v)
	local part = v.part
	local status, recipe = part:GetAttribute("Status"), part:GetAttribute("Recipe")
	clear(v)
	local base = part.CFrame * CFrame.new(0, HEIGHT[part:GetAttribute("Type")] or 0, if part:GetAttribute("Type") == "drink" then 0.9 else 0)
	local function put(id, cf, scale)
		local m = Food.build(id, cf, true, scale)
		if m then
			m.Parent = v.folder
			table.insert(v.models, m)
		end
	end
	local items = string.split(part:GetAttribute("Items") or "", ",")
	if status == "filling" or status == "cooking" then
		for i, id in items do
			if id ~= "" then
				put(id, base * CFrame.new((i - (#items + 1) / 2) * 0.75, 0, 0), 0.75)
			end
		end
	elseif status == "ready" then
		put(recipe, base, 1)
	elseif status == "burnt" then
		put("burnt", base, 1)
	end
	-- ไอคอนวัตถุดิบที่ยังขาด
	for _, c in v.need:GetChildren() do
		if c:IsA("ViewportFrame") then
			c:Destroy()
		end
	end
	local needs = Config.Recipes[recipe].items
	v.need.Visible = status == "empty" or status == "filling"
	if v.need.Visible then
		for _, id in needs do
			local has = table.find(items, id) ~= nil
			Ui.food(
				id,
				{ Size = UDim2.fromScale(1 / 3, 1), ImageTransparency = has and 0 or 0.45, BackgroundTransparency = has and 0.2 or 0.75, BackgroundColor3 = has and Ui.C.green or Ui.C.ink, corner = 8 },
				v.need
			)
		end
	end
	v.back.Visible = status == "cooking" or status == "ready"
	v.mark.Visible = status == "ready" or status == "burnt"
	v.mark.Text = status == "burnt" and "🔥" or "✔"
	v.mark.TextColor3 = Ui.C.green
end

local function add(part)
	if part:GetAttribute("Kind") ~= "station" or views[part] then
		return
	end
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.fromScale(3.6, 1.9)
	bb.StudsOffsetWorldSpace = Vector3.new(0, 2.6, 0)
	bb.AlwaysOnTop = true
	bb.MaxDistance = 45
	bb.Adornee = part
	local need = Ui.new("Frame", { Size = UDim2.fromScale(1, 0.6), BackgroundTransparency = 1 }, bb)
	Ui.new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0.02, 0) }, need)
	local back = Ui.new("Frame", { Size = UDim2.fromScale(0.9, 0.2), Position = UDim2.fromScale(0.05, 0.72), BackgroundColor3 = Ui.C.ink, corner = 8 }, bb)
	local bar = Ui.new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = Ui.C.gold, corner = 8 }, back)
	local mark = Ui.label("✔", 30, Ui.C.green, { Size = UDim2.fromScale(1, 0.7), TextScaled = true, TextStrokeTransparency = 0, Visible = false }, bb)
	bb.Parent = part
	local folder = Instance.new("Folder")
	folder.Name = "StationFood"
	folder.Parent = workspace
	local v = { part = part, models = {}, folder = folder, need = need, back = back, bar = bar, mark = mark }
	views[part] = v
	part:GetAttributeChangedSignal("Status"):Connect(function()
		redraw(v)
	end)
	part:GetAttributeChangedSignal("Items"):Connect(function()
		redraw(v)
	end)
	redraw(v)
end

function Stations.start(interact)
	interact.ChildAdded:Connect(add)
	for _, p in interact:GetChildren() do
		add(p)
	end
	RunService.Heartbeat:Connect(function()
		local now = workspace:GetServerTimeNow()
		for part, v in views do
			local status = part:GetAttribute("Status")
			if status == "cooking" then
				local a, b = part:GetAttribute("StartAt"), part:GetAttribute("DoneAt")
				v.bar.Size = UDim2.fromScale(math.clamp((now - a) / math.max(0.01, b - a), 0, 1), 1)
				v.bar.BackgroundColor3 = Ui.C.gold
			elseif status == "ready" then
				local d, b = part:GetAttribute("DoneAt"), part:GetAttribute("BurnAt")
				if b == 0 then
					v.bar.Size = UDim2.fromScale(1, 1)
					v.bar.BackgroundColor3 = Ui.C.green
				else
					local left = math.clamp((b - now) / (b - d), 0, 1)
					v.bar.Size = UDim2.fromScale(left, 1)
					v.bar.BackgroundColor3 = left > 0.4 and Ui.C.green or Ui.C.red
					v.mark.TextTransparency = left < 0.4 and (math.sin(now * 18) > 0 and 0 or 0.6) or 0
				end
			end
		end
	end)
end

function Stations.info()
	local out = {}
	for part in views do
		local items = part:GetAttribute("Items") or ""
		table.insert(
			out,
			{
				id = part:GetAttribute("Id"),
				type = part:GetAttribute("Type"),
				recipe = part:GetAttribute("Recipe"),
				status = part:GetAttribute("Status"),
				items = items == "" and {} or string.split(items, ","),
			}
		)
	end
	table.sort(out, function(a, b)
		return a.id < b.id
	end)
	return out
end

return Stations
