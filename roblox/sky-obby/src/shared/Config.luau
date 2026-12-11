--!strict
-- ค่าปรับแต่งเกม แก้ตรงนี้ที่เดียว
return {
	STAGE_COUNT = 12, -- จำนวนด่าน
	SEED = 2026, -- เปลี่ยนเลขนี้ = ได้แมพหน้าตาใหม่
	BASE_HEIGHT = 20,
	-- ลำดับชนิดด่าน (วนซ้ำจนครบ STAGE_COUNT และยากขึ้นเรื่อย ๆ)
	STAGE_ORDER = { "Jumps", "Lava", "Beam", "Spinner", "Disappear", "Truss", "Conveyor" },
	DATASTORE_NAME = "SkyObby_v1",
}
