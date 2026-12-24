--!nonstrict
-- หน้าจอผู้เล่น: HUD, ข้อความ, ร้านอัปเกรด, สรุปคืน, ลูกศรสอนเล่น, เอฟเฟกต์ผีหลอก
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local SoundService = game:GetService("SoundService")
local LocalizationService = game:GetService("LocalizationService")

local player = Players.LocalPlayer
local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Guide = require(Shared:WaitForChild("Guide"))
local Strings = require(Shared:WaitForChild("Strings"))
local Ui = require(script.Parent:WaitForChild("Ui"))
local Customers = require(script.Parent:WaitForChild("Customers"))
local Stations = require(script.Parent:WaitForChild("Stations"))
local State = ReplicatedStorage:WaitForChild("State")
local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local Notify = Remotes:WaitForChild("Notify")
local BuyUpgrade = Remotes:WaitForChild("BuyUpgrade")
local Map = workspace:WaitForChild("Map")
local Interact = Map:WaitForChild("Interact")
local CustomersFolder = State:WaitForChild("Customers")

Strings.setLocale(LocalizationService.RobloxLocaleId)
local L, C = Strings.get, Ui.C

local gui = Ui.new("ScreenGui", { Name = "Hud", ResetOnSpawn = false, IgnoreGuiInset = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling }, player:WaitForChild("PlayerGui"))
local scale = Ui.new("UIScale", {}, gui)
local function fit()
	local v = workspace.CurrentCamera.ViewportSize
	scale.Scale = math.clamp(math.min(v.X / 1100, v.Y / 620), 0.55, 1.25)
end
fit()
workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fit)

-- ===== เสียง (ไฟล์ที่มากับ Roblox) =====
local SOUNDS = {
	pick = { "swoosh.wav", 1.3 },
	add = { "snap.mp3", 1.2 },
	cook = { "splat.wav", 1.1 },
	take = { "swoosh.wav", 1 },
	trash = { "swoosh.wav", 0.7 },
	served = { "electronicpingshort.wav", 1.2 },
	appease = { "electronicpingshort.wav", 0.8 },
	bought = { "electronicpingshort.wav", 1.5 },
	start = { "bass.wav", 1 },
	haunt = { "bass.wav", 0.5 },
	refuse = { "snap.mp3", 0.6 },
	timeout = { "snap.mp3", 0.5 },
}
local sounds = {}
for k, d in SOUNDS do
	local s = Instance.new("Sound")
	s.SoundId = "rbxasset://sounds/" .. d[1]
	s.PlaybackSpeed = d[2]
	s.Volume = 0.45
	s.Parent = SoundService
	sounds[k] = s
end
local function play(k)
	if sounds[k] then
		sounds[k]:Play()
	end
end

-- ===== แถบบน =====
local top = Ui.new(
	"Frame",
	{ AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(470, 78), BackgroundColor3 = C.ink, BackgroundTransparency = 0.12, corner = 18, stroke = C.gold },
	gui
)
local nightLabel = Ui.label("", 20, C.gold, { Size = UDim2.fromOffset(130, 30), Position = UDim2.fromOffset(14, 8), TextXAlignment = Enum.TextXAlignment.Left }, top)
local heartsLabel = Ui.label("", 20, C.red, { Size = UDim2.fromOffset(150, 26), Position = UDim2.fromOffset(14, 42), TextXAlignment = Enum.TextXAlignment.Left }, top)
local timer = Ui.label("", 38, C.cream, { Size = UDim2.fromOffset(120, 50), Position = UDim2.fromOffset(175, 4), FontFace = Ui.Title }, top)
local quotaLabel = Ui.label("", 20, C.cream, { Size = UDim2.fromOffset(150, 30), Position = UDim2.fromOffset(306, 8), TextXAlignment = Enum.TextXAlignment.Right }, top)
local qBack = Ui.new("Frame", { Size = UDim2.fromOffset(270, 14), Position = UDim2.fromOffset(186, 54), BackgroundColor3 = C.panel, corner = 7 }, top)
local qBar = Ui.new("Frame", { Size = UDim2.fromScale(0, 1), BackgroundColor3 = C.gold, corner = 7 }, qBack)

-- ===== ของในมือ =====
local hand = Ui.new(
	"Frame",
	{ AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -14), Size = UDim2.fromOffset(210, 68), BackgroundColor3 = C.ink, BackgroundTransparency = 0.12, corner = 18, stroke = C.teal },
	gui
)
local handText = Ui.label("", 20, C.cream, { Size = UDim2.fromOffset(130, 60), Position = UDim2.fromOffset(72, 4) }, hand)
local handIcon = nil
local function drawHand()
	local id = player:GetAttribute("Held") or ""
	if handIcon then
		handIcon:Destroy()
		handIcon = nil
	end
	handText.Text = id == "" and L("empty") or L(id)
	handText.TextColor3 = id == "" and C.dim or C.cream
	if id ~= "" then
		handIcon = Ui.food(id, { Size = UDim2.fromOffset(62, 62), Position = UDim2.fromOffset(8, 3) }, hand)
	end
end
player:GetAttributeChangedSignal("Held"):Connect(drawHand)
drawHand()

-- ===== เหรียญ =====
local purse = Ui.new(
	"Frame",
	{ AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 8), Size = UDim2.fromOffset(130, 44), BackgroundColor3 = C.ink, BackgroundTransparency = 0.12, corner = 14, stroke = C.gold },
	gui
)
local purseText = Ui.label("", 22, C.gold, { Size = UDim2.fromScale(1, 1) }, purse)
local function drawPurse()
	purseText.Text = "🪙 " .. tostring(player:GetAttribute("Coins") or 0)
end
player:GetAttributeChangedSignal("Coins"):Connect(drawPurse)
drawPurse()

-- ===== ข้อความเด้ง =====
local toasts = Ui.new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 96), Size = UDim2.fromOffset(560, 200), BackgroundTransparency = 1 }, gui)
Ui.new("UIListLayout", { HorizontalAlignment = Enum.HorizontalAlignment.Center, Padding = UDim.new(0, 6), SortOrder = Enum.SortOrder.LayoutOrder }, toasts)
local toastOrder = 0
local function toast(text, color, seconds)
	toastOrder += 1
	local t = Ui.label(
		text,
		22,
		color or C.cream,
		{ AutomaticSize = Enum.AutomaticSize.XY, TextWrapped = false, BackgroundColor3 = C.ink, BackgroundTransparency = 0.15, corner = 12, pad = 10, LayoutOrder = -toastOrder },
		toasts
	)
	if (utf8.len(text) or #text) > 46 then
		t.TextWrapped = true
		t.AutomaticSize = Enum.AutomaticSize.Y
		t.Size = UDim2.fromOffset(540, 0)
	end
	task.delay(seconds or 1.8, function()
		TweenService:Create(t, TweenInfo.new(0.3), { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
		task.wait(0.35)
		t:Destroy()
	end)
end

-- ===== เมนูอาหาร (ซ้าย) =====
local menu = Ui.new(
	"Frame",
	{
		AnchorPoint = Vector2.new(0, 0.5),
		Position = UDim2.new(0, 12, 0.5, -20),
		Size = UDim2.fromOffset(216, 10),
		AutomaticSize = Enum.AutomaticSize.Y,
		BackgroundColor3 = C.ink,
		BackgroundTransparency = 0.15,
		corner = 16,
		stroke = C.teal,
		pad = 8,
	},
	gui
)
Ui.new("UIListLayout", { Padding = UDim.new(0, 6) }, menu)
local function drawMenu()
	for _, c in menu:GetChildren() do
		if c:IsA("Frame") then
			c:Destroy()
		end
	end
	local night = State:GetAttribute("Night") or 1
	for _, id in Config.RecipeOrder do
		local r = Config.Recipes[id]
		if r.night <= night then
			local row = Ui.new("Frame", { Size = UDim2.new(1, 0, 0, 46), BackgroundColor3 = C.panel, corner = 10 }, menu)
			Ui.food(id, { Size = UDim2.fromOffset(46, 46) }, row)
			Ui.label("=", 22, C.gold, { Size = UDim2.fromOffset(16, 46), Position = UDim2.fromOffset(47, 0) }, row)
			for i, item in r.items do
				Ui.food(item, { Size = UDim2.fromOffset(42, 42), Position = UDim2.fromOffset(66 + (i - 1) * 43, 2) }, row)
			end
		end
	end
end
drawMenu()

-- ===== ร้านอัปเกรด =====
local shop = Ui.new(
	"Frame",
	{ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(520, 400), BackgroundColor3 = C.ink, corner = 20, stroke = C.gold, Visible = false, ZIndex = 5 },
	gui
)
Ui.label(L("shop"), 30, C.gold, { Size = UDim2.new(1, 0, 0, 50), FontFace = Ui.Title }, shop)
local ICON = { stove = "🔥", charm = "🎵", shoes = "👟", tips = "🐱" }
local rows = {}
for i, id in Config.UpgradeOrder do
	local row = Ui.new("Frame", { Size = UDim2.fromOffset(488, 66), Position = UDim2.fromOffset(16, 54 + (i - 1) * 73), BackgroundColor3 = C.panel, corner = 12 }, shop)
	Ui.label(ICON[id], 34, nil, { Size = UDim2.fromOffset(60, 66) }, row)
	Ui.label(L("up_" .. id), 21, C.cream, { Size = UDim2.fromOffset(270, 28), Position = UDim2.fromOffset(64, 4), TextXAlignment = Enum.TextXAlignment.Left }, row)
	Ui.label(L("upd_" .. id), 15, C.dim, { Size = UDim2.fromOffset(280, 20), Position = UDim2.fromOffset(64, 28), TextXAlignment = Enum.TextXAlignment.Left }, row)
	local pips = {}
	for k = 1, 5 do
		pips[k] = Ui.new("Frame", { Size = UDim2.fromOffset(34, 7), Position = UDim2.fromOffset(64 + (k - 1) * 39, 53), corner = 3 }, row)
	end
	local b = Ui.new(
		"TextButton",
		{
			Size = UDim2.fromOffset(118, 46),
			Position = UDim2.fromOffset(360, 10),
			BackgroundColor3 = C.green,
			TextColor3 = C.ink,
			FontFace = Ui.Font,
			TextSize = 20,
			corner = 12,
			AutoButtonColor = true,
		},
		row
	)
	b.Activated:Connect(function()
		BuyUpgrade:FireServer(id)
	end)
	rows[id] = { pips = pips, button = b }
end
local closeB = Ui.new(
	"TextButton",
	{
		AnchorPoint = Vector2.new(0.5, 0),
		Size = UDim2.fromOffset(150, 40),
		Position = UDim2.new(0.5, 0, 1, -48),
		BackgroundColor3 = C.red,
		TextColor3 = C.cream,
		Text = L("close"),
		FontFace = Ui.Font,
		TextSize = 20,
		corner = 12,
	},
	shop
)
closeB.Activated:Connect(function()
	shop.Visible = false
end)
local function drawShop()
	local coins = player:GetAttribute("Coins") or 0
	for id, r in rows do
		local lv = player:GetAttribute("Up_" .. id) or 0
		for k, p in r.pips do
			p.BackgroundColor3 = k <= lv and C.gold or C.ink
		end
		local cost = Config.upgradeCost(id, lv)
		r.button.Text = cost and ("🪙 " .. cost) or L("max")
		r.button.BackgroundColor3 = cost and coins >= cost and C.green or C.dim
	end
end
player.AttributeChanged:Connect(drawShop)
drawShop()

-- ===== สรุปคืน =====
local results = Ui.new(
	"Frame",
	{ AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(460, 370), BackgroundColor3 = C.ink, corner = 22, stroke = C.gold, Visible = false, ZIndex = 4 },
	gui
)
local rTitle = Ui.label("", 32, C.gold, { Size = UDim2.new(1, 0, 0, 60), FontFace = Ui.Title }, results)
local rStars = Ui.label("", 54, C.gold, { Size = UDim2.new(1, 0, 0, 70), Position = UDim2.fromOffset(0, 58) }, results)
local rBody = Ui.label("", 23, C.cream, { Size = UDim2.new(1, -40, 0, 150), Position = UDim2.fromOffset(20, 134), LineHeight = 1.25 }, results)
local rNext = Ui.label("", 21, C.teal, { Size = UDim2.new(1, -40, 0, 60), Position = UDim2.fromOffset(20, 296) }, results)
local function showResults()
	local g = function(k)
		return State:GetAttribute("R_" .. k) or 0
	end
	local win, night = g("Stars") > 0, State:GetAttribute("Night") or 1
	rTitle.Text = win and L("results_win", night) or L("results_lose")
	rTitle.TextColor3 = win and C.gold or C.red
	rStars.Text = string.rep("★", g("Stars")) .. string.rep("☆", 3 - g("Stars"))
	rBody.Text = `🍽️ {L("r_served")}: {g("Served")}\n👻 {L("r_ghosts")}: {g("Ghosts")}\n⚡ {L("r_combo")}: x{g("Combo")}\n🪙 {L("r_coins")}: +{g("Coins")}`
	local unlock = ""
	if win then
		for _, id in Config.RecipeOrder do
			if Config.Recipes[id].night == night + 1 then
				unlock = "\n" .. L("new_dish") .. " " .. L(id)
			end
		end
	end
	rNext.Text = L("next", win and night + 1 or night) .. unlock
	shop.Visible = false
	results.Visible = true
end

-- ===== ลูกศรนำทาง (คืนแรก และตอนรอเปิดร้าน) =====
local arrowPart = Instance.new("Part")
arrowPart.Name = "GuideArrow"
arrowPart.Size = Vector3.new(0.2, 0.2, 0.2)
arrowPart.Transparency = 1
arrowPart.Anchored = true
arrowPart.CanCollide, arrowPart.CanQuery, arrowPart.CanTouch = false, false, false
arrowPart.Parent = workspace
local arrow = Ui.new("BillboardGui", { Size = UDim2.fromScale(2.6, 2.6), AlwaysOnTop = true, Adornee = arrowPart, Enabled = false }, arrowPart)
Ui.label("▼", 60, C.gold, { Size = UDim2.fromScale(1, 1), TextScaled = true, TextStrokeTransparency = 0, TextStrokeColor3 = C.ink }, arrow)
local function guideTarget()
	local phase = State:GetAttribute("Phase")
	if phase == "lobby" then
		return "Bell"
	elseif phase ~= "night" or (player:GetAttribute("BestNight") or 1) > 1 then
		return nil
	end
	local orders, t = {}, workspace:GetServerTimeNow()
	for _, c in CustomersFolder:GetChildren() do
		if c:GetAttribute("Leaving") == "" and t >= c:GetAttribute("ArriveAt") then
			table.insert(orders, { slot = c:GetAttribute("Slot"), recipe = c:GetAttribute("Recipe"), ghost = c:GetAttribute("Ghost") ~= "", deadline = c:GetAttribute("Deadline") })
		end
	end
	local h = player:GetAttribute("Held") or ""
	return Guide.next(h ~= "" and h or nil, orders, Stations.info())
end

-- ===== ผีหลอก: ไฟดับ จอเขียว =====
local tint = Ui.new("ColorCorrectionEffect", { Name = "Haunt", Enabled = false }, Lighting)
local haunting = false
local function haunt()
	if haunting then
		return
	end
	haunting = true
	local dimmed = {}
	for _, d in Map:GetDescendants() do
		if d:IsA("Light") and d.Enabled then
			d.Enabled = false
			table.insert(dimmed, d)
		end
	end
	tint.Enabled = true
	tint.TintColor = Color3.fromRGB(130, 255, 170)
	tint.Contrast = 0.25
	tint.Brightness = -0.12
	task.delay(Config.HauntSeconds, function()
		TweenService:Create(tint, TweenInfo.new(0.8), { TintColor = Color3.new(1, 1, 1), Contrast = 0, Brightness = 0 }):Play()
		for _, l in dimmed do
			if l.Parent then
				l.Enabled = true
			end
		end
		task.wait(0.8)
		tint.Enabled = false
		haunting = false
	end)
end

-- ===== ตัวเลขเงินลอย =====
local function floatText(slot, text, color)
	local a = Instance.new("Part")
	a.Anchored, a.CanCollide, a.CanQuery, a.Transparency = true, false, false, 1
	a.Size = Vector3.new(0.2, 0.2, 0.2)
	a.CFrame = CFrame.new(Customers.position(slot))
	a.Parent = workspace
	local bb = Ui.new("BillboardGui", { Size = UDim2.fromScale(6, 2.2), AlwaysOnTop = true, Adornee = a }, a)
	Ui.label(text, 40, color, { Size = UDim2.fromScale(1, 1), TextScaled = true, TextStrokeTransparency = 0, FontFace = Ui.Title }, bb)
	TweenService:Create(a, TweenInfo.new(1.4, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { CFrame = a.CFrame + Vector3.new(0, 4, 0) }):Play()
	task.delay(1.5, function()
		a:Destroy()
	end)
end

Notify.OnClientEvent:Connect(function(kind, a, coins, combo)
	play(kind)
	if kind == "served" then
		floatText(a, "+" .. coins, C.gold)
		if combo and combo >= 3 then
			toast(L("combo", combo), C.gold, 1.2)
		end
	elseif kind == "appease" then
		floatText(a, "👻 +" .. coins, C.teal)
		toast(L("appease", coins), C.teal)
	elseif kind == "haunt" then
		haunt()
		toast(L("haunt"), C.red, 3.5)
	elseif kind == "timeout" then
		toast(L("timeout"), C.red)
	elseif kind == "start" then
		toast(L("tip_ghost"), C.teal, 7)
	elseif kind == "open_upgrades" then
		drawShop()
		shop.Visible = not shop.Visible
	elseif kind ~= "pick" and kind ~= "add" and kind ~= "take" and kind ~= "trash" and kind ~= "bought" then
		toast(L(kind), kind == "cook" and C.gold or C.cream)
	end
end)

-- แปลปุ่มกดตามภาษา
local PROMPT = { ingredient = "take", station = "use", slot = "serve", trash = "trash", soda = "soda", bell = "bell", upgrade = "upgrade" }
local function localize(part)
	local kind, pr = part:GetAttribute("Kind"), part:FindFirstChildOfClass("ProximityPrompt")
	if pr and PROMPT[kind] then
		pr.ActionText = L(PROMPT[kind])
		pr.ObjectText = if kind == "ingredient" then L(part:GetAttribute("Id")) else ""
	end
end
Interact.ChildAdded:Connect(localize)
for _, p in Interact:GetChildren() do
	localize(p)
end

local warned = false
local function onPhase()
	local phase = State:GetAttribute("Phase")
	drawMenu()
	warned = false
	if phase == "results" then
		showResults()
	else
		results.Visible = false
	end
end
State:GetAttributeChangedSignal("Phase"):Connect(onPhase)
State:GetAttributeChangedSignal("Night"):Connect(drawMenu)
Customers.start(CustomersFolder)
Stations.start(Interact)
onPhase()
player:GetAttributeChangedSignal("NoSave"):Connect(function()
	if player:GetAttribute("NoSave") then
		toast(L("nosave"), C.red, 5)
	end
end)

-- ซ่อนกันสาดเมื่อกล้องอยู่ใต้มัน ไม่งั้นบังทั้งจอตอนหันไปหาลูกค้า
local awningParts = {}
task.spawn(function()
	local awning = Map:WaitForChild("Shop"):WaitForChild("FoodTruck"):WaitForChild("Awning")
	for _, d in awning:GetDescendants() do
		if d:IsA("BasePart") then
			table.insert(awningParts, d)
		end
	end
end)
local awningHidden = false
local function updateAwning()
	local p = workspace.CurrentCamera.CFrame.Position
	local hide = p.Z < 1 and p.Z > -13 and p.Y > 5 and p.Y < 17 and math.abs(p.X) < 19
	if hide ~= awningHidden then
		awningHidden = hide
		for _, d in awningParts do
			d.LocalTransparencyModifier = hide and 1 or 0
		end
	end
end

local lastGuide, target = 0, nil
RunService.RenderStepped:Connect(function()
	local phase, now = State:GetAttribute("Phase"), workspace:GetServerTimeNow()
	nightLabel.Text = L("night", State:GetAttribute("Night") or 1)
	local hearts = State:GetAttribute("Hearts") or Config.MaxHearts
	heartsLabel.Text = string.rep("❤", hearts) .. string.rep("♡", Config.MaxHearts - hearts)
	if phase == "night" then
		local left = math.max(0, math.ceil((State:GetAttribute("EndsAt") or now) - now))
		timer.Text = string.format("%d:%02d", left // 60, left % 60)
		timer.TextColor3 = left <= Config.LastCall and C.red or C.cream
		if left <= Config.LastCall and not warned then
			warned = true
			toast(L("closing"), C.gold, 2.5)
		end
	else
		timer.Text = phase == "results" and tostring(math.max(0, math.ceil((State:GetAttribute("NextAt") or now) - now))) or "🌙"
		timer.TextColor3 = C.cream
	end
	local coins, quota = State:GetAttribute("Coins") or 0, State:GetAttribute("Quota") or 0
	quotaLabel.Text = if phase == "lobby" then L("crew") else `🪙 {coins}/{quota}`
	qBar.Size = UDim2.fromScale(quota > 0 and math.clamp(coins / quota, 0, 1) or 0, 1)
	qBar.BackgroundColor3 = quota > 0 and coins >= quota and C.green or C.gold
	if os.clock() - lastGuide > 0.25 then
		lastGuide = os.clock()
		local name = guideTarget()
		target = name and Interact:FindFirstChild(name) or nil
	end
	updateAwning()
	arrow.Enabled = target ~= nil
	if target then
		arrowPart.CFrame = CFrame.new(target.CFrame.Position + Vector3.new(0, 3.4 + math.sin(os.clock() * 5) * 0.35, 0))
	end
end)
