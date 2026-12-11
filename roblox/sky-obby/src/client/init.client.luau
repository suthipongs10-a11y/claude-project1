--!strict
-- HUD: แสดงด่านปัจจุบัน + ข้อความตอนผ่านเช็กพอยต์/ชนะ
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("Config"))

local player = Players.LocalPlayer
local leaderstats = player:WaitForChild("leaderstats")
local stage = leaderstats:WaitForChild("Stage") :: IntValue
local wins = leaderstats:WaitForChild("Wins") :: IntValue

local gui = Instance.new("ScreenGui")
gui.Name = "ObbyHud"
gui.ResetOnSpawn = false

local function label(position: UDim2, size: UDim2): TextLabel
	local l = Instance.new("TextLabel")
	l.AnchorPoint = Vector2.new(0.5, 0)
	l.Position = position
	l.Size = size
	l.BackgroundColor3 = Color3.fromRGB(20, 20, 30)
	l.BackgroundTransparency = 0.35
	l.TextColor3 = Color3.new(1, 1, 1)
	l.Font = Enum.Font.GothamBold
	l.TextScaled = true
	local corner = Instance.new("UICorner")
	corner.CornerRadius = UDim.new(0, 10)
	corner.Parent = l
	l.Parent = gui
	return l
end

local stageLabel = label(UDim2.new(0.5, 0, 0, 8), UDim2.new(0, 200, 0, 36))
local toast = label(UDim2.new(0.5, 0, 0.2, 0), UDim2.new(0, 320, 0, 48))
toast.Visible = false

gui.Parent = player:WaitForChild("PlayerGui")

local function refresh()
	stageLabel.Text = string.format("ด่าน %d / %d", stage.Value + 1, Config.STAGE_COUNT)
end

local toastId = 0
local function showToast(text: string)
	toastId += 1
	local id = toastId
	toast.Text = text
	toast.Visible = true
	task.delay(2.5, function()
		if toastId == id then
			toast.Visible = false
		end
	end)
end

stage.Changed:Connect(function(value)
	refresh()
	if value > 0 then
		showToast("ผ่านเช็กพอยต์!")
	end
end)
wins.Changed:Connect(function()
	showToast("ชนะแล้ว! เก่งมาก")
end)
refresh()
