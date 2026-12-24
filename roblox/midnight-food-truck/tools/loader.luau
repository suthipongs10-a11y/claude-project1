-- โหลดโมดูลเกมใน Lune โดยให้มี global แบบ Roblox (Instance, Vector3, ...)
local fs = require("@lune/fs")
local luau = require("@lune/luau")
local roblox = require("@lune/roblox")

local Loader = {}

local function normalize(path: string): string
	local out = {}
	for _, seg in string.split(path, "/") do
		if seg == ".." and #out > 0 and out[#out] ~= ".." then
			table.remove(out)
		elseif seg ~= "." and seg ~= "" then
			table.insert(out, seg)
		end
	end
	return table.concat(out, "/")
end

function Loader.new(extra: { [string]: any }?)
	local cache = {}
	local globals: { [string]: any } = {}
	for k, v in roblox :: any do
		globals[k] = v
	end
	for k, v in extra or {} do
		globals[k] = v
	end
	local load
	function load(path: string)
		path = normalize(path)
		if cache[path] ~= nil then
			return cache[path]
		end
		local dir = string.match(path, "^(.*)/[^/]+$") or "."
		local env: { [string]: any } = table.clone(globals)
		env.require = function(target)
			return load(dir .. "/" .. target)
		end
		local fn = luau.load(luau.compile(fs.readFile(path .. ".luau"), { debugLevel = 2 }), {
			debugName = path,
			environment = env,
			injectGlobals = true,
		})
		local res = fn()
		cache[path] = if res == nil then true else res
		return cache[path]
	end
	return load
end

return Loader
