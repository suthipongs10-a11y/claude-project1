--!nonstrict
-- ตัวช่วยสร้าง UI + ภาพ 3D ของอาหารใน ViewportFrame
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Food = require(ReplicatedStorage:WaitForChild("Shared"):WaitForChild("FoodModels"))
local Ui = {}

Ui.C = {
	ink = Color3.fromRGB(25, 27, 46),
	panel = Color3.fromRGB(34, 37, 62),
	cream = Color3.fromRGB(255, 246, 224),
	gold = Color3.fromRGB(255, 203, 92),
	teal = Color3.fromRGB(56, 189, 186),
	red = Color3.fromRGB(240, 86, 70),
	green = Color3.fromRGB(116, 211, 104),
	dim = Color3.fromRGB(160, 164, 196),
}
Ui.Font = Font.new("rbxasset://fonts/families/BuilderSans.json", Enum.FontWeight.Bold)
Ui.Title = Font.new("rbxasset://fonts/families/FredokaOne.json")

function Ui.new(class, props, parent)
	local i = Instance.new(class)
	if i:IsA("GuiObject") then
		i.BorderSizePixel = 0
	end
	for k, v in props do
		if k ~= "corner" and k ~= "stroke" and k ~= "pad" then
			i[k] = v
		end
	end
	if props.corner then
		local c = Instance.new("UICorner")
		c.CornerRadius = UDim.new(0, props.corner)
		c.Parent = i
	end
	if props.stroke then
		local s = Instance.new("UIStroke")
		s.Color = props.stroke
		s.Thickness = 2
		s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		s.Parent = i
	end
	if props.pad then
		local p = Instance.new("UIPadding")
		local u = UDim.new(0, props.pad)
		p.PaddingLeft, p.PaddingRight, p.PaddingTop, p.PaddingBottom = u, u, u, u
		p.Parent = i
	end
	i.Parent = parent
	return i
end

function Ui.label(text, size, color, props, parent)
	local base = {
		BackgroundTransparency = 1,
		Text = text,
		TextSize = size,
		TextColor3 = color or Ui.C.cream,
		FontFace = Ui.Font,
		TextXAlignment = Enum.TextXAlignment.Center,
		TextWrapped = true,
	}
	for k, v in props do
		base[k] = v
	end
	return Ui.new("TextLabel", base, parent)
end

-- รูปอาหาร 3 มิติ
function Ui.food(id, props, parent)
	local base = { BackgroundTransparency = 1, Ambient = Color3.fromRGB(190, 185, 200), LightColor = Color3.fromRGB(255, 244, 225), LightDirection = Vector3.new(-0.6, -1, -0.5) }
	for k, v in props do
		base[k] = v
	end
	local vp = Ui.new("ViewportFrame", base, parent)
	local model = Food.build(id, CFrame.new(), true)
	if model then
		model.Parent = vp
		local cf, size = model:GetBoundingBox()
		local cam = Instance.new("Camera")
		cam.FieldOfView = 30
		local r = math.max(size.X, size.Y, size.Z)
		cam.CFrame = CFrame.lookAt(cf.Position + Vector3.new(0.25, 0.85, 1).Unit * r * 2.15, cf.Position)
		cam.Parent = vp
		vp.CurrentCamera = cam
	end
	return vp
end

return Ui
