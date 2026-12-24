--!nonstrict
-- เซิร์ฟเวอร์คุมทุกอย่าง: ของในมือ สถานี ลูกค้า เงิน ผู้เล่นส่งได้แค่ "กดตรงนี้"
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Kitchen = require(Shared.Kitchen)
local Shift = require(Shared.Shift)
local Food = require(Shared.FoodModels)
local Kit = require(Shared.Kit)
local SaveData = require(script.Parent.SaveData)

local Interact = workspace:WaitForChild("Map"):WaitForChild("Interact")

local function make(class, name, parent)
	local i = Instance.new(class)
	i.Name = name
	i.Parent = parent
	return i
end
local State = make("Folder", "State", ReplicatedStorage)
local CustomersFolder = make("Folder", "Customers", State)
local Remotes = make("Folder", "Remotes", ReplicatedStorage)
local Notify = make("RemoteEvent", "Notify", Remotes)
local BuyUpgrade = make("RemoteEvent", "BuyUpgrade", Remotes)

local random = Random.new()
local function now()
	return workspace:GetServerTimeNow()
end

local held: { [Player]: string? } = {}
local stations = {}
local stationParts = {}
local shift = nil

State:SetAttribute("Phase", "lobby")
State:SetAttribute("Night", 1)

-- ===== ของในมือ =====
local function showHeld(player)
	local char = player.Character
	if not char then
		return
	end
	local old = char:FindFirstChild("HeldItem")
	if old then
		old:Destroy()
	end
	local id = held[player]
	local root = char:FindFirstChild("HumanoidRootPart")
	if not id or not root then
		return
	end
	local cf = root.CFrame * CFrame.new(0, 0.1, -1.9)
	local model = Food.build(id, cf, false, 1.15)
	if not model then
		return
	end
	model.Name = "HeldItem"
	local handle = Instance.new("Part")
	handle.Name = "Handle"
	handle.Size = Vector3.new(0.2, 0.2, 0.2)
	handle.Transparency = 1
	handle.CanCollide, handle.CanTouch, handle.CanQuery = false, false, false
	handle.Massless = true
	handle.CFrame = cf
	handle.Parent = model
	Kit.weld(model, handle)
	local w = Instance.new("WeldConstraint")
	w.Part0, w.Part1 = root, handle
	w.Parent = handle
	model.Parent = char
end
local function setHeld(player, id)
	if held[player] == id then
		return
	end
	held[player] = id
	player:SetAttribute("Held", id or "")
	showHeld(player)
end

-- ===== สถานี =====
local function publishStation(st)
	local p = stationParts[st.id]
	p:SetAttribute("Recipe", st.recipe)
	p:SetAttribute("Items", table.concat(st.items, ","))
	p:SetAttribute("StartAt", st.startAt)
	p:SetAttribute("DoneAt", st.doneAt)
	p:SetAttribute("BurnAt", if st.burnAt == math.huge then 0 else st.burnAt)
	p:SetAttribute("Status", st.status)
end

-- ===== อัปเกรด: ทั้งทีมใช้ระดับสูงสุดของคนในเซิร์ฟเวอร์ =====
local function crewLevel(id: string): number
	local best = 0
	for _, pl in Players:GetPlayers() do
		local prof = SaveData.get(pl)
		if prof then
			best = math.max(best, prof.upgrades[id] or 0)
		end
	end
	return best
end
local function mul(id: string): number
	return 1 + crewLevel(id) * (Config.Upgrades :: any)[id].per
end

local function publishProfile(player)
	local p = SaveData.get(player)
	if not p then
		return
	end
	player:SetAttribute("Coins", p.coins)
	player:SetAttribute("BestNight", p.night)
	for id in Config.Upgrades do
		player:SetAttribute("Up_" .. id, p.upgrades[id] or 0)
	end
	for _, g in Config.Ghosts do
		player:SetAttribute("Book_" .. g, p.book[g] or 0)
	end
	local ls = player:FindFirstChild("leaderstats")
	if ls then
		ls.Coins.Value = p.coins
		ls.Night.Value = p.night
	end
end
local function applySpeed(player)
	local char, p = player.Character, SaveData.get(player)
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	if hum and p then
		hum.WalkSpeed = Config.WalkSpeed + (p.upgrades.shoes or 0) * Config.Upgrades.shoes.per
	end
end

-- ===== คืนทำงาน =====
local function publishShift()
	State:SetAttribute("Coins", shift and shift.coins or 0)
	State:SetAttribute("Quota", shift and shift.quota or 0)
	State:SetAttribute("Hearts", shift and shift.hearts or Config.MaxHearts)
	State:SetAttribute("Combo", shift and shift.combo or 0)
end
local function crewNight(): number
	local best = 1
	for _, pl in Players:GetPlayers() do
		local p = SaveData.get(pl)
		if p then
			best = math.max(best, p.night)
		end
	end
	return best
end

local function publishCustomer(c)
	local f = Instance.new("Configuration")
	f.Name = tostring(c.id)
	f:SetAttribute("Slot", c.slot)
	f:SetAttribute("Recipe", c.recipe)
	f:SetAttribute("Ghost", c.ghost or "")
	f:SetAttribute("Disguised", c.disguised)
	f:SetAttribute("Seed", c.seed)
	f:SetAttribute("From", c.from)
	f:SetAttribute("ArriveAt", c.arriveAt)
	f:SetAttribute("Patience", c.patience)
	f:SetAttribute("Deadline", c.deadline)
	f:SetAttribute("Leaving", "")
	f.Parent = CustomersFolder
end
local function dismiss(c, how: string)
	local f = CustomersFolder:FindFirstChild(tostring(c.id))
	if f then
		f:SetAttribute("LeaveAt", now())
		f:SetAttribute("Leaving", how)
		task.delay(9, function()
			f:Destroy()
		end)
	end
end
local LEAVE = { served = "happy", appease = "vanish", haunt = "haunt", timeout = "angry" }

local function handle(ev)
	if not ev then
		return
	end
	if ev.type == "spawn" then
		publishCustomer(ev.customer)
	elseif LEAVE[ev.type] then
		dismiss(ev.customer, LEAVE[ev.type])
		Notify:FireAllClients(ev.type, ev.slot, ev.coins, ev.combo, ev.customer.ghost)
	end
end

local function startNight()
	if State:GetAttribute("Phase") ~= "lobby" then
		return
	end
	local night = crewNight()
	shift = Shift.new({
		night = night,
		players = math.max(1, #Players:GetPlayers()),
		patienceMul = mul("charm"),
		tipsMul = mul("tips"),
		now = now(),
		random = function()
			return random:NextNumber()
		end,
	})
	CustomersFolder:ClearAllChildren()
	State:SetAttribute("Night", night)
	State:SetAttribute("EndsAt", shift.endAt)
	publishShift()
	State:SetAttribute("Phase", "night")
	Notify:FireAllClients("start", night)
end

local function finishNight()
	local s = shift
	shift = nil
	local stars = s:stars()
	for _, c in s.customers do
		dismiss(c, "angry")
	end
	-- แพ้ก็ได้เงินครึ่งหนึ่ง จะได้มีแรงเล่นต่อ
	local pay = if stars > 0 then s.coins else math.floor(s.coins * 0.5)
	local ghosts = 0
	for _, n in s.appeased do
		ghosts += n
	end
	State:SetAttribute("R_Stars", stars)
	State:SetAttribute("R_Coins", pay)
	State:SetAttribute("R_Served", s.served)
	State:SetAttribute("R_Ghosts", ghosts)
	State:SetAttribute("R_Combo", s.bestCombo)
	State:SetAttribute("NextAt", now() + Config.ResultsTime)
	State:SetAttribute("Phase", "results")
	for _, pl in Players:GetPlayers() do
		local p = SaveData.get(pl)
		if p then
			p.coins += pay
			p.served += s.served
			for g, n in s.appeased do
				p.book[g] = (p.book[g] or 0) + n
			end
			if stars > 0 and p.night <= s.night then
				p.night += 1 -- เพื่อนใหม่ขยับทีละคืน ไม่ข้ามเนื้อหา
			end
			publishProfile(pl)
			task.spawn(SaveData.save, pl)
		end
	end
	task.delay(Config.ResultsTime, function()
		State:SetAttribute("Night", crewNight())
		State:SetAttribute("Phase", "lobby")
	end)
end

-- ===== จุดกด =====
local actions = {}
function actions.ingredient(player, part)
	if held[player] and held[player] ~= part:GetAttribute("Id") then
		return "hands_full"
	end
	setHeld(player, part:GetAttribute("Id"))
	return "pick"
end
function actions.soda(player)
	if held[player] and held[player] ~= "redsoda" then
		return "hands_full"
	end
	setHeld(player, "redsoda")
	return "pick"
end
function actions.trash(player)
	if not held[player] then
		return nil
	end
	setHeld(player, nil)
	return "trash"
end
function actions.station(player, part)
	local st = stations[part:GetAttribute("Id")]
	local item, ev = Kitchen.interact(st, held[player], now(), mul("stove"))
	setHeld(player, item)
	publishStation(st)
	return ev
end
function actions.slot(player, part)
	if not shift then
		return "no_customer"
	end
	local item, ev = shift:serve(part:GetAttribute("Id"), held[player], now())
	setHeld(player, item)
	handle(ev)
	publishShift()
	if ev and (ev.type == "refuse" or ev.type == "confused") then
		local f = CustomersFolder:FindFirstChild(tostring(ev.customer.id))
		if f then
			f:SetAttribute("Deadline", ev.customer.deadline)
		end
	end
	return if ev and not LEAVE[ev.type] then ev.type else nil
end
function actions.bell()
	startNight()
	return nil
end
function actions.upgrade()
	return "open_upgrades"
end

local lastPress: { [Player]: number } = {}
local function bind(part)
	local prompt = part:FindFirstChildOfClass("ProximityPrompt")
	local kind = part:GetAttribute("Kind")
	if not prompt or not actions[kind] then
		return
	end
	if kind == "station" then
		local st = Kitchen.new(part:GetAttribute("Id"), part:GetAttribute("Type"))
		stations[st.id] = st
		stationParts[st.id] = part
		publishStation(st)
	end
	local range = prompt.MaxActivationDistance + 8
	prompt.Triggered:Connect(function(player)
		-- กันกดรัว/กดจากไกล
		local t = os.clock()
		if not SaveData.get(player) or t - (lastPress[player] or 0) < 0.08 then
			return
		end
		lastPress[player] = t
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		if not root or (root.CFrame.Position - part.CFrame.Position).Magnitude > range then
			return
		end
		local ev = actions[kind](player, part)
		if ev then
			Notify:FireClient(player, ev, part.Name)
		end
	end)
end
for _, part in Interact:GetChildren() do
	bind(part)
end

BuyUpgrade.OnServerEvent:Connect(function(player, id)
	local p = SaveData.get(player)
	if not p or type(id) ~= "string" or not (Config.Upgrades :: any)[id] then
		return
	end
	local cost = Config.upgradeCost(id, p.upgrades[id] or 0)
	if not cost or p.coins < cost then
		return
	end
	p.coins -= cost
	p.upgrades[id] = (p.upgrades[id] or 0) + 1
	publishProfile(player)
	applySpeed(player)
	Notify:FireClient(player, "bought", id)
end)

-- ===== ผู้เล่นเข้า/ออก =====
local function onCharacter(player, char)
	held[player] = nil
	player:SetAttribute("Held", "")
	char:WaitForChild("Humanoid")
	char:WaitForChild("HumanoidRootPart")
	applySpeed(player)
end
local function onPlayer(player)
	local ls = make("Folder", "leaderstats", nil)
	make("IntValue", "Coins", ls)
	make("IntValue", "Night", ls)
	ls.Parent = player
	player:SetAttribute("Held", "")
	player.CharacterAdded:Connect(function(char)
		onCharacter(player, char)
	end)
	local _, ok = SaveData.load(player)
	if not player.Parent then
		SaveData.release(player)
		return
	end
	publishProfile(player)
	player:SetAttribute("Loaded", true)
	player:SetAttribute("NoSave", not ok)
	if player.Character then
		onCharacter(player, player.Character)
	end
	if State:GetAttribute("Phase") == "lobby" then
		State:SetAttribute("Night", crewNight())
	end
end
Players.PlayerAdded:Connect(onPlayer)
for _, pl in Players:GetPlayers() do
	task.spawn(onPlayer, pl)
end
Players.PlayerRemoving:Connect(function(player)
	held[player] = nil
	lastPress[player] = nil
	SaveData.release(player)
end)
game:BindToClose(function()
	for _, pl in Players:GetPlayers() do
		task.spawn(SaveData.save, pl)
	end
	task.wait(2)
end)

-- ===== ลูปหลัก =====
publishShift()
while true do
	task.wait(0.2)
	local t = now()
	for _, st in stations do
		if Kitchen.refresh(st, t) then
			publishStation(st)
		end
	end
	if shift then
		local ended = false
		for _, ev in shift:step(t) do
			if ev.type == "end" then
				ended = true
			else
				handle(ev)
			end
		end
		publishShift()
		if ended then
			finishNight()
		end
	end
end
