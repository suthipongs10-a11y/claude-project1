# ทางเดินตู้นอนม่านแดงกลางดึก: ม่านสองชั้นสองฝั่งพลิ้วตามแรงรถ ห่วงจับแกว่งพร้อมกัน ไฟเพดานหรี่ บันไดเหล็ก รองเท้าใต้เตียง
from u_s30lib import *
CAM=(.10,-2.3,1.56);LOOK=(-.02,4.5,1.30)
def build(ph=0,day=False):
    a2=math.tau*ph;scene(cam=CAM,look=LOOK,lens=24,sky=('#6a90c0','#f4e0c0',.7) if day else ('#070c1c','#141c38',.4),exposure=.30 if day else 1.35,seed=930);tcar(ph,CR,-3.6,9.4,day,5,1,3,open_=((-1,1,1),(1,2,0)))
    # แสงข้างนอกกวาดผ่านทางเดิน
    s=max(0,math.sin(a2))**2;lamp(-.2,.6+ph*7,2.0,(26 if day else 9)*s+.1,'#fff0d0' if day else '#a8c0ff',(.5,.7),'AREA',look=(.0,.6+ph*7,0));lamp(0,-2.6,1.9,20 if day else 9,'#ffe0c0' if day else '#ffc8a0',.8,'AREA',look=(0,3,1.1))
    if day:lamp(0,8.9,1.6,40,'#ffe8c0',(.7,1.0),'AREA',look=(0,0,.8))
    # รถเข็นน้ำท้ายตู้
    lbag(-.40,2.5,.0,74,.62,0,'#8a5a34');mist_card(0,9,1.2,1.0,2.2,'#ffd8a8',.10,.5,seed=int(ph*8)*0+2,scale=.4)
LAMPS=[('l0',(0,.9,2.72)),('l2',(0,4.5,2.72)),('l4',(0,8.1,2.72)),('win',(0,9.4,1.4)),('b1',(-.43,1.5,1.0)),('b2',(.43,3.4,1.8))]
if __name__=='__main__':run2('u_tsleep',build,(0,0,640,384),LAMPS,thr=6,feather=4)
