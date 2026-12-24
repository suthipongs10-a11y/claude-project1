-- Roblox จำลองบน Lune: instance จริง + เวลาเสมือน + event เพื่อรันสคริปต์เกมตัวจริงนอก Studio
local roblox = require("@lune/roblox")
local fs = require("@lune/fs")
local Loader = require("../tools/loader")

return function(opts)
	local M: any = { time = 1000, errors = {} }
	-- ===== ตัวตั้งเวลาเสมือน =====
	local queue, seq = {}, 0
	local function push(at, co, ...)
		seq += 1
		table.insert(queue, { at = at, n = seq, co = co, args = table.pack(...) })
	end
	local function resume(co, ...)
		local ok, err = coroutine.resume(co, ...)
		if not ok then
			table.insert(M.errors, tostring(err) .. "\n" .. debug.traceback(co))
		end
	end
	local function asThread(f)
		return if type(f) == "thread" then f else coroutine.create(f)
	end
	local task = {}
	function task.wait(n)
		local at = M.time
		push(M.time + math.max(n or 0, 1 / 60), coroutine.running())
		coroutine.yield()
		return M.time - at
	end
	function task.spawn(f, ...)
		local co = asThread(f)
		resume(co, ...)
		return co
	end
	function task.defer(f, ...)
		push(M.time, asThread(f), ...)
	end
	function task.delay(n, f, ...)
		push(M.time + n, asThread(f), ...)
	end
	function M.advance(dt)
		local stop = M.time + dt
		while true do
			local best
			for i, q in queue do
				if q.at <= stop and (not best or q.at < queue[best].at or (q.at == queue[best].at and q.n < queue[best].n)) then
					best = i
				end
			end
			if not best then
				break
			end
			local q = table.remove(queue, best)
			M.time = math.max(M.time, q.at)
			resume(q.co, table.unpack(q.args, 1, q.args.n))
		end
		M.time = stop
	end

	-- ===== event =====
	local signals = setmetatable({}, { __mode = "k" }) :: any
	local function newSignal()
		local s: any = { list = {} }
		function s:Connect(f)
			table.insert(self.list, f)
			return { Disconnect = function() end }
		end
		s.Once = s.Connect
		function s:Fire(...)
			for _, f in table.clone(self.list) do
				task.spawn(f, ...)
			end
		end
		return s
	end
	local reg: { any } = {}
	local function slotFor(inst)
		for _, r in reg do
			if r.inst == inst then
				return r
			end
		end
		local r = { inst = inst, sig = {}, vals = {} }
		table.insert(reg, r)
		return r
	end
	local function sig(inst, name)
		local r = slotFor(inst)
		r.sig[name] = r.sig[name] or newSignal()
		return r.sig[name]
	end
	M.signal = sig
	local function prop(class, name, default)
		roblox.implementProperty(class, name, function(i)
			local v = slotFor(i).vals[name]
			if v == nil then
				return if type(default) == "function" then default(i) else default
			end
			return v
		end, function(i, v)
			slotFor(i).vals[name] = v
		end)
	end
	if not opts.shared then
		for class, names in
			{
				ProximityPrompt = { "Triggered" },
				RemoteEvent = { "OnServerEvent", "OnClientEvent" },
				Player = { "CharacterAdded" },
				Players = { "PlayerAdded", "PlayerRemoving" },
				RunService = { "RenderStepped", "Heartbeat" },
				TextButton = { "Activated" },
				Instance = { "ChildAdded", "ChildRemoved", "AttributeChanged" },
			}
		do
			for _, n in names do
				roblox.implementProperty(class, n, function(i)
					return sig(i, n)
				end, function() end)
			end
		end
		prop("Player", "Character", nil)
		prop("Player", "UserId", 1)
		prop("Players", "LocalPlayer", nil)
		roblox.implementMethod("Instance", "WaitForChild", function(i, name)
			for _ = 1, 200 do
				local c = i:FindFirstChild(name)
				if c then
					return c
				end
				task.wait(0.05)
			end
			error("WaitForChild ไม่เจอ " .. name)
		end)
		roblox.implementMethod("Instance", "GetPropertyChangedSignal", function(i, n)
			return sig(i, "P:" .. n)
		end)
		roblox.implementMethod("Instance", "GetAttributeChangedSignal", function(i, n)
			return sig(i, "A:" .. n)
		end)
		roblox.implementMethod("Workspace", "GetServerTimeNow", function()
			return M.time
		end)
		roblox.implementMethod("Players", "GetPlayers", function(i)
			local out = {}
			for _, c in i:GetChildren() do
				if c.ClassName == "Player" then
					table.insert(out, c)
				end
			end
			return out
		end)
		roblox.implementMethod("RemoteEvent", "FireAllClients", function(i, ...)
			table.insert(M.sent, table.pack(...))
			sig(i, "OnClientEvent"):Fire(...)
		end)
		roblox.implementMethod("RemoteEvent", "FireClient", function(i, _pl, ...)
			table.insert(M.sent, table.pack(...))
			sig(i, "OnClientEvent"):Fire(...)
		end)
		roblox.implementMethod("RemoteEvent", "FireServer", function(i, ...)
			sig(i, "OnServerEvent"):Fire(M.player, ...)
		end)
		roblox.implementMethod("Sound", "Play", function() end)
		roblox.implementMethod("DataModel", "BindToClose", function(_, f)
			M.onClose = f
		end)
		roblox.implementMethod("TweenService", "Create", function(_, inst, _, props)
			return {
				Play = function()
					for k, v in props do
						inst[k] = v
					end
				end,
			}
		end)
		roblox.implementMethod("Model", "GetBoundingBox", function(m)
			local lo, hi = nil, nil
			for _, p in m:GetDescendants() do
				if p:IsA("BasePart") then
					local a, b = p.CFrame.Position - p.Size / 2, p.CFrame.Position + p.Size / 2
					lo = lo and lo:Min(a) or a
					hi = hi and hi:Max(b) or b
				end
			end
			return roblox.CFrame.new((lo + hi) / 2), hi - lo
		end)
		M.store = opts.store or {}
		roblox.implementMethod("DataStoreService", "GetDataStore", function()
			return {
				GetAsync = function(_, k)
					if M.storeDown then
						error("DataStore ล่ม")
					end
					return M.store[k]
				end,
				UpdateAsync = function(_, k, f)
					M.saves += 1
					local v = f(M.store[k])
					local copy = table.clone(v)
					copy.upgrades, copy.book = table.clone(v.upgrades), table.clone(v.book)
					M.store[k] = copy
				end,
			}
		end)
	end
	M.sent, M.saves = {}, 0

	local game = roblox.deserializePlace(fs.readFile(opts.place))
	M.game = game
	local workspace = game:GetService("Workspace")
	local cam = roblox.Instance.new("Camera")
	cam.Parent = workspace
	cam.ViewportSize = roblox.Vector2.new(1280, 720)
	game:GetService("LocalizationService").RobloxLocaleId = opts.locale or "en-us"
	workspace.CurrentCamera = cam

	-- require แบบ Roblox: รับ ModuleScript หรือ "./Name"
	local cache: { any } = {}
	local env: { [string]: any } = {}
	for k, v in roblox :: any do
		env[k] = v
	end
	local rng = opts.seed or 1
	env.Random = {
		new = function()
			return {
				NextNumber = function()
					rng = (rng * 16807) % 2147483647
					return rng / 2147483647
				end,
			}
		end,
	}
	env.TweenInfo = {
		new = function(...)
			return { ... }
		end,
	}
	env.game, env.workspace, env.task = game, workspace, task
	env.warn = function(...)
		table.insert(M.errors, "warn: " .. table.concat({ ... } :: any, " "))
	end
	env.os = setmetatable({
		clock = function()
			return M.time
		end,
	}, { __index = os })
	local luau = require("@lune/luau")
	local function run(script)
		local e = table.clone(env)
		e.script = script
		e.require = function(target)
			local mod = if type(target) == "string" then script.Parent:FindFirstChild((string.gsub(target, "^%./", ""))) else target
			assert(mod, "require ไม่เจอ " .. tostring(target))
			for _, c in cache do
				if c[1] == mod then
					return c[2]
				end
			end
			local res = run(mod)
			table.insert(cache, { mod, res })
			return res
		end
		return luau.load(luau.compile(script.Source, { debugLevel = 2 }), { debugName = script:GetFullName(), environment = e, injectGlobals = true })()
	end
	M.run = function(script)
		task.spawn(function()
			run(script)
		end)
	end
	M.task = task
	-- ส่งต่อ event ที่ Lune ไม่ยิงเอง (attribute/child) โดยเทียบค่าทุกเฟรม
	local seen: { any } = {}
	function M.watch(inst)
		table.insert(seen, { inst = inst, attrs = {}, kids = {} })
	end
	function M.pump()
		for _, w in seen do
			local changed = false
			for k, v in w.inst:GetAttributes() do
				if w.attrs[k] ~= v then
					w.attrs[k] = v
					changed = true
					sig(w.inst, "A:" .. k):Fire()
				end
			end
			if changed then
				sig(w.inst, "AttributeChanged"):Fire()
			end
			local cur = w.inst:GetChildren()
			for _, c in cur do
				if not table.find(w.kids, c) then
					sig(w.inst, "ChildAdded"):Fire(c)
				end
			end
			for _, c in w.kids do
				if not table.find(cur, c) then
					sig(w.inst, "ChildRemoved"):Fire(c)
				end
			end
			w.kids = cur
		end
	end
	function M.join(name, id)
		local p = roblox.Instance.new("Player")
		p.Name = name
		p.UserId = id
		p.Parent = game:GetService("Players")
		local gui = roblox.Instance.new("Folder")
		gui.Name = "PlayerGui"
		gui.Parent = p
		local char = roblox.Instance.new("Model")
		local root = roblox.Instance.new("Part")
		root.Name = "HumanoidRootPart"
		root.Parent = char
		local hum = roblox.Instance.new("Humanoid")
		hum.Name = "Humanoid"
		hum.Parent = char
		char.Name = name
		char.Parent = workspace
		p.Character = char
		return p
	end
	return M
end
