-- รันสคริปต์เซิร์ฟเวอร์ + ไคลเอนต์ตัวจริงใน Roblox จำลอง แล้วให้บอทเล่นหลายคืน
-- ใช้: lune run tests/integration <place.rbxl>
local process = require("@lune/process")
local roblox = require("@lune/roblox")
local place = process.args[1] or "MidnightFoodTruck.rbxl"
local M = require("./mock")({ place = place, seed = 42, locale = "th-th" })
local game = M.game
local RS, SSS = game:GetService("ReplicatedStorage"), game:GetService("ServerScriptService")
local Interact = game:GetService("Workspace").Map.Interact
local failed = 0
local function check(cond, msg)
	print((cond and "  ok   " or "  FAIL ") .. msg)
	if not cond then
		failed += 1
	end
end

local p1 = M.join("P1", 101)
M.player = p1
game:GetService("Players").LocalPlayer = p1
M.run(SSS.Server.Main)
M.advance(1)
local State = RS:FindFirstChild("State")
check(State ~= nil and #M.errors == 0, "เซิร์ฟเวอร์เริ่มได้")
M.watch(State)
M.watch(State.Customers)
M.watch(p1)
for _, p in Interact:GetChildren() do
	if p:GetAttribute("Kind") == "station" then
		M.watch(p)
	end
end
local client = game:GetService("StarterPlayer").StarterPlayerScripts.Client
M.run(client.Main)
M.advance(1)
M.pump()
check(#M.errors == 0, "หน้าจอผู้เล่นเริ่มได้")
check(p1:GetAttribute("Coins") == 0 and p1:FindFirstChild("leaderstats") ~= nil, "โหลดโปรไฟล์ใหม่")

local RunS = game:GetService("RunService")
local frames = 0
for i, e in M.errors do
	print("ERROR ตอนเริ่ม: " .. e)
end
local function frame(dt)
	M.advance(dt)
	M.pump()
	frames += 1
	if frames % 3 == 0 then
		M.signal(RunS, "RenderStepped"):Fire(dt)
		M.signal(RunS, "Heartbeat"):Fire(dt)
	end
end
local function press(player, name, far)
	local part = Interact:FindFirstChild(name)
	player.Character.HumanoidRootPart.CFrame = roblox.CFrame.new(part.CFrame.Position + roblox.Vector3.new(far or 0, 0, 2))
	M.signal(part:FindFirstChildOfClass("ProximityPrompt"), "Triggered"):Fire(player)
end

press(p1, "Ingredient_pork", 60)
check(p1:GetAttribute("Held") == "", "กดจากไกลไม่ได้")
M.advance(0.2)
press(p1, "Ingredient_pork")
check(p1:GetAttribute("Held") == "pork" and p1.Character:FindFirstChild("HeldItem") ~= nil, "หยิบหมู มีโมเดลในมือ")
M.advance(0.2)
press(p1, "Trash")
check(p1:GetAttribute("Held") == "" and p1.Character:FindFirstChild("HeldItem") == nil, "ทิ้งของได้")

-- ใช้ Guide ตัวเดียวกับลูกศรสอนเล่น
local Guide = require("../tools/loader").new()("src/shared/Guide")
local function think(player)
	local orders, stations = {}, {}
	for _, c in State.Customers:GetChildren() do
		if c:GetAttribute("Leaving") == "" and M.time >= c:GetAttribute("ArriveAt") then
			table.insert(orders, { slot = c:GetAttribute("Slot"), recipe = c:GetAttribute("Recipe"), ghost = c:GetAttribute("Ghost") ~= "", deadline = c:GetAttribute("Deadline") })
		end
	end
	for _, p in Interact:GetChildren() do
		if p:GetAttribute("Kind") == "station" then
			local items = p:GetAttribute("Items")
			table.insert(
				stations,
				{
					id = p:GetAttribute("Id"),
					type = p:GetAttribute("Type"),
					recipe = p:GetAttribute("Recipe"),
					status = p:GetAttribute("Status"),
					items = items == "" and {} or string.split(items, ","),
				}
			)
		end
	end
	local h = player:GetAttribute("Held")
	return Guide.next(h ~= "" and h or nil, orders, stations)
end
local arrowShown = false
local function playNight(step, idle)
	M.advance(0.2)
	press(p1, "Bell")
	M.pump()
	local nextAct = M.time + 1
	local guard = 0
	while State:GetAttribute("Phase") == "night" and guard < 4000 do
		guard += 1
		frame(0.1)
		local a = game:GetService("Workspace"):FindFirstChild("GuideArrow")
		arrowShown = arrowShown or (a ~= nil and a.BillboardGui.Enabled)
		if not idle and M.time >= nextAct then
			local t = think(p1)
			if t then
				press(p1, t)
			end
			nextAct = M.time + (t and step or 0.3)
		end
	end
	local r = { stars = State:GetAttribute("R_Stars"), coins = State:GetAttribute("R_Coins"), ghosts = State:GetAttribute("R_Ghosts"), served = State:GetAttribute("R_Served") }
	for _ = 1, 170 do
		frame(0.1)
	end
	return r
end
local cam = game:GetService("Workspace").CurrentCamera
local flap = game:GetService("Workspace").Map.Shop.FoodTruck.Awning:FindFirstChildWhichIsA("BasePart")
cam.CFrame = roblox.CFrame.new(3, 11, -7)
for _ = 1, 6 do
	frame(0.05)
end
local hidden = flap.LocalTransparencyModifier
cam.CFrame = roblox.CFrame.new(3, 11, 40)
for _ = 1, 6 do
	frame(0.05)
end
check(hidden == 1 and flap.LocalTransparencyModifier == 0, "กันสาดซ่อนเมื่อบังกล้อง และกลับมาเมื่อถอยออก")
local r1 = playNight(2.2)
print(`  คืน 1: {r1.stars} ดาว {r1.coins} เหรียญ เสิร์ฟ {r1.served} ผี {r1.ghosts}`)
check(r1.stars >= 1 and r1.ghosts >= 1, "คืนแรกผ่าน และได้เจอผี")
check(arrowShown, "ลูกศรสอนเล่นขึ้น")
check(p1:GetAttribute("BestNight") == 2, "ปลดคืนที่ 2")
check(M.store["p_101"] and M.store["p_101"].coins == r1.coins, "เซฟเงินแล้ว")
check(State:GetAttribute("Phase") == "lobby", "กลับมารอเปิดร้าน")

local coins = p1:GetAttribute("Coins")
local buy = RS.Remotes.BuyUpgrade
buy:FireServer("shoes")
check(p1:GetAttribute("Coins") == coins - 80 and p1.Character.Humanoid.WalkSpeed == 19, "ซื้อรองเท้า วิ่งเร็วขึ้น")
buy:FireServer("nope")
buy:FireServer({})
buy:FireServer(12)
for _ = 1, 12 do
	buy:FireServer("tips")
end
check(p1:GetAttribute("Coins") >= 0, "ซื้อเกินเงินไม่ได้ และข้อมูลมั่วไม่พัง")

local p2 = M.join("P2", 202)
M.signal(game:GetService("Players"), "PlayerAdded"):Fire(p2)
M.advance(0.5)
local r2 = playNight(2)
print(`  คืน 2: {r2.stars} ดาว {r2.coins} เหรียญ`)
check(
	p2:GetAttribute("BestNight") == 2 and p2:GetAttribute("Coins") == r2.coins,
	"เพื่อนที่เพิ่งเข้าได้เงินด้วย แต่ขยับทีละคืน"
)

local before = p1:GetAttribute("BestNight")
local r3 = playNight(2, true)
check(r3.stars == 0 and p1:GetAttribute("BestNight") == before, "ไม่ทำอะไรเลย = แพ้ ไม่ข้ามคืน")
for _ = 1, 120 do
	frame(0.1)
end
check(#State.Customers:GetChildren() == 0, "ลูกค้าถูกเก็บกวาดหมด")
local cm = game:GetService("Workspace"):FindFirstChild("CustomerModels")
check(cm and #cm:GetChildren() == 0, "โมเดลลูกค้าถูกเก็บกวาดหมด")

-- DataStore ล่ม: ต้องไม่เซฟทับข้อมูลเดิม
M.store["p_303"] = { coins = 9999, night = 7, upgrades = {}, book = {}, served = 1 }
M.storeDown = true
local p3 = M.join("P3", 303)
M.signal(game:GetService("Players"), "PlayerAdded"):Fire(p3)
M.advance(8)
check(p3:GetAttribute("NoSave") == true, "โหลดไม่ได้ แจ้งเตือนผู้เล่น")
M.signal(game:GetService("Players"), "PlayerRemoving"):Fire(p3)
M.advance(1)
check(M.store["p_303"].coins == 9999, "ไม่เซฟทับข้อมูลเดิมตอน DataStore ล่ม")

for i, e in M.errors do
	if i <= 6 then
		print("ERROR: " .. e)
	end
end
check(#M.errors == 0, "ไม่มี error ระหว่างเล่น (" .. #M.errors .. ")")
print(failed == 0 and "\nผ่านทั้งหมด" or `\nไม่ผ่าน {failed} ข้อ`)
process.exit(failed == 0 and 0 or 1)
