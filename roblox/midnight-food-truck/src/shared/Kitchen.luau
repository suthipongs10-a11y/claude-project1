--!strict
-- กติกาสถานีปรุงอาหาร (ไม่พึ่ง Roblox API จึงเทสต์นอก Studio ได้)
local Config = require("./Config")
local Kitchen = {}

export type Station = {
	id: string,
	type: string,
	recipe: string,
	status: string, -- empty | filling | cooking | ready | burnt
	items: { string },
	startAt: number,
	doneAt: number,
	burnAt: number,
}

function Kitchen.recipeFor(stationType: string): string?
	for id, r in Config.Recipes do
		if r.station == stationType then
			return id
		end
	end
	return nil
end

function Kitchen.new(id: string, stationType: string): Station
	local recipe = Kitchen.recipeFor(stationType)
	assert(recipe, "ไม่มีสูตรสำหรับสถานี " .. stationType)
	return { id = id, type = stationType, recipe = recipe, status = "empty", items = {}, startAt = 0, doneAt = 0, burnAt = math.huge }
end

local function reset(st: Station)
	st.status = "empty"
	st.items = {}
	st.startAt, st.doneAt, st.burnAt = 0, 0, math.huge
end
Kitchen.reset = reset

-- เดินเวลา คืน true ถ้าสถานะเปลี่ยน
function Kitchen.refresh(st: Station, now: number): boolean
	if st.status == "cooking" and now >= st.doneAt then
		st.status = "ready"
		if now >= st.burnAt then
			st.status = "burnt"
		end
		return true
	elseif st.status == "ready" and now >= st.burnAt then
		st.status = "burnt"
		return true
	end
	return false
end

function Kitchen.missing(st: Station): { string }
	local out = {}
	if st.status ~= "empty" and st.status ~= "filling" then
		return out
	end
	for _, item in Config.Recipes[st.recipe].items do
		if not table.find(st.items, item) then
			table.insert(out, item)
		end
	end
	return out
end

-- ผู้เล่นกดใช้สถานี คืน (ของในมือใหม่, เหตุการณ์)
function Kitchen.interact(st: Station, held: string?, now: number, speed: number): (string?, string)
	Kitchen.refresh(st, now)
	if held then
		if table.find(Kitchen.missing(st), held) then
			table.insert(st.items, held)
			st.status = "filling"
			if #Kitchen.missing(st) == 0 then
				local r = Config.Recipes[st.recipe]
				st.status = "cooking"
				st.startAt = now
				st.doneAt = now + r.cook / speed
				st.burnAt = if r.burn then st.doneAt + r.burn else math.huge
				return nil, "cook"
			end
			return nil, "add"
		end
		if st.status == "ready" or st.status == "burnt" then
			return held, "hands_full"
		elseif st.status == "cooking" then
			return held, "busy"
		end
		return held, "wrong_item"
	end
	if st.status == "ready" then
		local dish = st.recipe
		reset(st)
		return dish, "take"
	elseif st.status == "burnt" then
		reset(st)
		return "burnt", "take_burnt"
	elseif st.status == "cooking" then
		return nil, "busy"
	end
	return nil, "need_items"
end

return Kitchen
