--!strict
-- ตัวเกมหลัก: สร้างแมพ, เช็กพอยต์, ตาย/เกิดใหม่, เส้นชัย, เซฟข้อมูล
local CollectionService = game:GetService("CollectionService")
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage.Shared.Config)
local MapBuilder = require(script.MapBuilder)

local map = MapBuilder.build()

local store: DataStore? = nil
pcall(function()
	store = DataStoreService:GetDataStore(Config.DATASTORE_NAME)
end)

local function getStats(player: Player): (IntValue?, IntValue?)
	local ls = player:FindFirstChild("leaderstats")
	if not ls then
		return nil, nil
	end
	return ls:FindFirstChild("Stage") :: IntValue?, ls:FindFirstChild("Wins") :: IntValue?
end

local function playerFromHit(hit: BasePart): (Player?, Humanoid?)
	local model = hit:FindFirstAncestorOfClass("Model")
	if not model then
		return nil, nil
	end
	local humanoid = model:FindFirstChildOfClass("Humanoid")
	if not humanoid or humanoid.Health <= 0 then
		return nil, nil
	end
	return Players:GetPlayerFromCharacter(model), humanoid
end

local function teleportToPad(character: Model, index: number)
	local pad = map.pads[index]
	character:PivotTo(CFrame.new(pad.Position + Vector3.new(0, 5, 0)))
end

-- ของอันตราย: แตะแล้วตาย
local function hookKill(part: Instance)
	if part:IsA("BasePart") then
		part.Touched:Connect(function(hit)
			local _, humanoid = playerFromHit(hit)
			if humanoid then
				humanoid.Health = 0
			end
		end)
	end
end
for _, part in CollectionService:GetTagged(MapBuilder.KILL_TAG) do
	hookKill(part)
end
CollectionService:GetInstanceAddedSignal(MapBuilder.KILL_TAG):Connect(hookKill)

-- เช็กพอยต์และเส้นชัย
local winDebounce: { [Player]: boolean } = {}
for index, pad in map.pads do
	if index == 0 then
		continue
	end
	pad.Touched:Connect(function(hit)
		local player = playerFromHit(hit)
		if not player then
			return
		end
		local stage, wins = getStats(player)
		if not stage or not wins then
			return
		end
		if index == map.stageCount then
			if winDebounce[player] then
				return
			end
			winDebounce[player] = true
			wins.Value += 1
			stage.Value = 0
			task.wait(1.5)
			if player.Character then
				teleportToPad(player.Character, 0)
			end
			winDebounce[player] = nil
		elseif index > stage.Value then
			stage.Value = index
		end
	end)
end

local function save(player: Player)
	local stage, wins = getStats(player)
	if store and stage and wins then
		pcall(function()
			(store :: DataStore):SetAsync("p_" .. player.UserId, { stage = stage.Value, wins = wins.Value })
		end)
	end
end

local function onPlayerAdded(player: Player)
	local data: any = nil
	if store then
		pcall(function()
			data = (store :: DataStore):GetAsync("p_" .. player.UserId)
		end)
	end

	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local stage = Instance.new("IntValue")
	stage.Name = "Stage"
	stage.Value = if data and type(data.stage) == "number" then math.clamp(data.stage, 0, map.stageCount - 1) else 0
	stage.Parent = ls
	local wins = Instance.new("IntValue")
	wins.Name = "Wins"
	wins.Value = if data and type(data.wins) == "number" then data.wins else 0
	wins.Parent = ls
	ls.Parent = player

	local function onCharacter(character: Model)
		if stage.Value > 0 then
			character:WaitForChild("HumanoidRootPart", 10)
			task.wait(0.1)
			teleportToPad(character, stage.Value)
		end
	end
	player.CharacterAdded:Connect(onCharacter)
	if player.Character then
		onCharacter(player.Character)
	end
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, player in Players:GetPlayers() do
	task.spawn(onPlayerAdded, player)
end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	winDebounce[player] = nil
end)

game:BindToClose(function()
	for _, player in Players:GetPlayers() do
		save(player)
	end
end)
