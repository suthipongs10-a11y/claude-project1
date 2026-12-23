# เรือนกองทุนไฟไหม้ตอนตีสอง: เปลวไฟจากหน้าต่างและหลังคา ควันแดง ประกายไฟลอย ต้นศรีตรังโดนแสงส้ม
from u_fund import *
import u_fund
def fire(ph=0,day=False):u_fund.build(ph,False,1)
if __name__=='__main__':run2('u_burn',fire,(0,0,640,384),[('door',(.3,1.7,1.4)),('fl1',(3.45,1.4,2.0)),('fl2',(3.45,1.4,4.4)),('roof',(2.9,2.4,6.2)),('low',(2.75,-.5,.6))],thr=7,feather=8)
