return function(root, out, fs, serde)
	local items = {}
	local function n(x)
		return math.floor(x * 1000 + 0.5) / 1000
	end
	for _, d in root:GetDescendants() do
		if d:IsA("BasePart") and d.Transparency < 1 then
			local shape = "box"
			if d.ClassName == "WedgePart" then
				shape = "wedge"
			elseif d:FindFirstChildOfClass("SpecialMesh") then
				shape = "ball"
			elseif d.ClassName == "Part" and d.Shape.Name == "Cylinder" then
				shape = "cyl"
			elseif d.ClassName == "Part" and d.Shape.Name == "Ball" then
				shape = "ball"
			end
			local c = { d.CFrame:GetComponents() }
			for i, v in c do
				c[i] = n(v)
			end
			local item: any = {
				k = shape,
				s = { n(d.Size.X), n(d.Size.Y), n(d.Size.Z) },
				c = c,
				rgb = { n(d.Color.R), n(d.Color.G), n(d.Color.B) },
				m = d.Material.Name,
				t = n(d.Transparency),
				ref = n(d.Reflectance),
			}
			for _, ch in d:GetChildren() do
				if ch:IsA("Light") then
					item.l = { ch.ClassName, n(ch.Color.R), n(ch.Color.G), n(ch.Color.B), n(ch.Range), n(ch.Brightness) }
				elseif ch:IsA("SurfaceGui") then
					local label = ch:FindFirstChildOfClass("TextLabel")
					item.txt = { ch.Face.Name, label.Text, n(label.TextColor3.R), n(label.TextColor3.G), n(label.TextColor3.B), ch.LightInfluence == 0 }
				end
			end
			table.insert(items, item)
		end
	end
	fs.writeFile(out, serde.encode("json", items))
	print("preview items", #items)
end
