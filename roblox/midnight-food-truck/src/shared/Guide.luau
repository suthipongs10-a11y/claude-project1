--!strict
-- บอกว่าผู้เล่นควรทำอะไรต่อ ใช้ชี้ลูกศรสอนเล่น (และให้บอทเทสต์สมดุล)
local Config = require("./Config")
local Guide = {}

export type Order = { slot: number, recipe: string, ghost: boolean, deadline: number }
export type StationInfo = { id: string, type: string, recipe: string, status: string, items: { string } }

local function missing(st: StationInfo): { string }
	local out = {}
	if st.status == "empty" or st.status == "filling" then
		for _, i in Config.Recipes[st.recipe].items do
			if not table.find(st.items, i) then
				table.insert(out, i)
			end
		end
	end
	return out
end

-- คืนชื่อจุดกดใน Map.Interact หรือ nil ถ้าให้รอ
function Guide.next(held: string?, orders: { Order }, stations: { StationInfo }): string?
	table.sort(orders, function(a, b)
		return a.deadline < b.deadline
	end)
	if held == "redsoda" then
		for _, o in orders do
			if o.ghost then
				return "Slot_" .. o.slot
			end
		end
		return "Trash"
	elseif held == "burnt" then
		return "Trash"
	elseif held and Config.Recipes[held] then
		for _, o in orders do
			if not o.ghost and o.recipe == held then
				return "Slot_" .. o.slot
			end
		end
		return if #orders > 0 then "Trash" else nil
	elseif held then
		local best = nil
		for _, st in stations do
			if table.find(missing(st), held) and (not best or st.status == "filling") then
				best = "Station_" .. st.id
			end
		end
		return best or "Trash"
	end

	-- มือว่าง: หยิบของที่สุกแล้วก่อน แล้วค่อยจัดการผี แล้วเริ่มทำจานใหม่
	local need: { [string]: number } = {}
	for _, o in orders do
		if not o.ghost then
			need[o.recipe] = (need[o.recipe] or 0) + 1
		end
	end
	for _, st in stations do
		if st.status == "burnt" or (st.status == "ready" and (need[st.recipe] or 0) > 0) then
			return "Station_" .. st.id
		end
	end
	for _, o in orders do
		if o.ghost then
			return "Soda"
		end
	end
	for _, st in stations do
		if st.status == "cooking" and need[st.recipe] then
			need[st.recipe] -= 1
		end
	end
	for _, o in orders do
		if not o.ghost and need[o.recipe] > 0 then
			local target: StationInfo? = nil
			for _, st in stations do
				if st.recipe == o.recipe and #missing(st) > 0 and (not target or st.status == "filling") then
					target = st
				end
			end
			if target then
				return "Ingredient_" .. missing(target)[1]
			end
		end
	end
	return nil
end

return Guide
