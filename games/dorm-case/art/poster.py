# ภาพโปสต์ความละเอียดเต็ม (ไม่ลดสี) จากฉากในเกม: python poster.py <ฉาก> <กว้าง> <สูง> "กล้อง x,y,z" "มอง x,y,z" <เลนส์> <ชื่อไฟล์> [จังหวะ 0-1] [ค่าแสง]
import sys,importlib,os
a=sys.argv[1:];sys.argv=sys.argv[:1]
import bpy
from mathutils import Vector
m=importlib.import_module(a[0]);v=lambda s:tuple(float(x) for x in s.split(','))
m.CAM,m.LOOK=v(a[3]),v(a[4]);m.build(float(a[7]) if len(a)>7 else 0)
s=bpy.context.scene;s.render.resolution_x=int(a[1]);s.render.resolution_y=int(a[2]);s.camera.data.lens=float(a[5]);s.camera.data.sensor_fit='HORIZONTAL'
if len(a)>8:s.view_settings.exposure=float(a[8])
if os.environ.get('THREADS'):s.render.threads_mode='FIXED';s.render.threads=int(os.environ['THREADS'])
s.render.image_settings.file_format='PNG';s.render.filepath=a[6];bpy.ops.render.render(write_still=True)
