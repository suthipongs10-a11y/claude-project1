// What becomes of what the players leave behind, in three languages: the page /privacy of the web site (web.mjs). Google asks for it before anybody may come in by way
// of Google. It says what the server really does, so whoever changes one of these has to change it here as well: accounts.mjs (words, guests, how long), google.mjs,
// guard.mjs (addresses, 30 days), diary.mjs and saga.mjs (14 days), somsee.mjs (the last lines of the chat, 300 lines of what the owner did), cash.mjs, hall.mjs, phasai (14 backups).
/** the day it was last changed */
export const SINCE = { th: '2 มกราคม 2570', en: '2 January 2027', zh: '2027年1月2日' };
/** [heading, [line, ...]]: several lines are a list, one is a paragraph. {page} = the page of the game on Facebook */
export const PRIVACY = {
  th: [
    ['ข้อมูลที่เราเก็บ', [
      'บัญชี: ชื่อบัญชีที่คุณตั้ง และรหัสผ่านที่แปลงเป็นรหัสแบบย้อนกลับไม่ได้ ทีมงานอ่านรหัสผ่านของคุณไม่ได้ เราไม่ขอชื่อจริง อีเมล หรือเบอร์โทร',
      'ตัวละครและการเล่น: ชื่อตัวละคร เลเวล ของในเกม เพื่อน กิลด์ การซื้อขาย และเพชร รวมถึงเวลาที่เล่นและผลการสู้บอส',
      'ที่อยู่ IP และข้อสังเกตด้านความปลอดภัย เช่น ส่งคำสั่งผิดปกติหรือโพสต์โฆษณา เพื่อป้องกันการโกงและการก่อกวน',
      'แชทรวม แชทแมพ และชื่อห้องแชท: ทีมงานเห็นข้อความล่าสุดเพื่อดูแลความเรียบร้อย ข้อความที่เข้าข่ายก่อกวนหรือโฆษณาอาจถูกเก็บไว้กับบันทึกความปลอดภัย ส่วนข้อความกระซิบ ปาร์ตี้ กิลด์ แชทใกล้ตัว และในห้องแชท ไม่แสดงให้ทีมงาน' ]],
    ['ถ้าเข้าเกมด้วย Google', [
      'เราขอจาก Google เพียงเลขประจำตัวที่บอกว่าเป็นคนเดิม (สิทธิ์ openid) เราไม่ได้ขอและไม่ได้รับอีเมล ชื่อ รูป รายชื่อติดต่อ หรือรหัสผ่าน Google ของคุณ',
      'เลขนั้นถูกแปลงเป็นรหัสแบบย้อนกลับไม่ได้ก่อนเก็บ และใช้เพื่อให้คุณเข้าบัญชีเกมเดิมได้เท่านั้น ไม่ส่งต่อให้ใคร',
      'ยกเลิกการเชื่อมต่อได้ทุกเมื่อที่หน้าบัญชี Google ของคุณ ในส่วนการเชื่อมต่อกับแอปของบุคคลที่สาม รหัสที่เราเก็บไว้จะยังอยู่จนกว่าคุณจะขอให้ลบ' ]],
    ['เราใช้ข้อมูลทำอะไร', ['ใช้ให้เกมทำงานและเก็บความคืบหน้าของคุณ ป้องกันการโกง แก้ปัญหา และปรับสมดุลเกม เราไม่ขายข้อมูล และไม่ใช้ข้อมูลเพื่อโฆษณา']],
    ['สิ่งที่ผู้เล่นคนอื่นเห็น', ['ชื่อตัวละคร เลเวล อาชีพ ของที่สวมใส่ กิลด์ สถานะออนไลน์ แมพที่อยู่ และสิ่งที่คุณพิมพ์ในแชท คนในกิลด์เห็นเวลาที่คุณออนไลน์ล่าสุดด้วย ชื่อบัญชีที่ใช้เข้าเกมไม่แสดงให้ผู้เล่นคนอื่นเห็น']],
    ['สิ่งที่เก็บในเบราว์เซอร์ของคุณ', ['กุญแจที่ทำให้ไม่ต้องเข้าสู่ระบบใหม่ทุกครั้ง การตั้งค่าเกม ภาษาที่เลือก และคุกกี้ชั่วคราวระหว่างเข้าด้วย Google เราไม่มีคุกกี้โฆษณาหรือคุกกี้ติดตาม']],
    ['บริการอื่นที่เกี่ยวข้อง', [
      'เซิร์ฟเวอร์เกมเช่าจาก DigitalOcean ข้อมูลของเกมเก็บอยู่ที่นั่น',
      'Google เกี่ยวข้องเมื่อคุณกดเข้าเกมด้วย Google และเมื่อหน้าเว็บแสดงคลิปจาก YouTube',
      'เราเปิดเผยข้อมูลแก่หน่วยงานรัฐเมื่อกฎหมายบังคับเท่านั้น' ]],
    ['เก็บไว้นานแค่ไหน', [
      'บัญชีและตัวละคร: ตลอดเวลาที่คุณยังมีบัญชี รวมถึงรหัสการเข้าสู่ระบบซึ่งมีที่อยู่ IP ในรูปที่แปลงแล้ว',
      'ผู้เล่นแบบเกสต์ที่ไม่กลับมา: ลบหลัง 90 วัน หรือ 30 วันถ้ายังไม่ได้สร้างตัวละคร',
      'รายละเอียดเวลาเล่นและการสู้บอส: 14 วัน ยกเว้นสถิติผู้พิชิตบอสแต่ละตัวซึ่งมีชื่อตัวละคร',
      'ประวัติการเติมเพชร ใช้บัตร และซื้อของด้วยเพชร: เก็บเป็นหลักฐานการทำรายการ อาจยังอยู่หลังลบบัญชี',
      'ที่อยู่ IP ของผู้เล่นและบันทึกความปลอดภัย: 30 วันหลังพบครั้งล่าสุด ที่อยู่ที่ถูกระงับเก็บไว้จนกว่าจะยกเลิกการระงับ บันทึกการทำงานของทีมงาน 300 รายการล่าสุดอาจยังมีชื่อบัญชีหรือที่อยู่นั้น',
      'บันทึกการทำงานของเซิร์ฟเวอร์ ซึ่งอาจมีชื่อบัญชีหรือที่อยู่ IP: เก็บในพื้นที่จำกัดและถูกแทนที่ด้วยบันทึกใหม่',
      'ไฟล์สำรอง: เก็บ 14 ไฟล์ล่าสุด ข้อมูลที่ลบแล้วจะหายจากไฟล์สำรองเมื่อไฟล์เก่าถูกแทนที่' ]],
    ['สิทธิ์ของคุณ', ['คุณขอดู ขอแก้ไข หรือขอให้ลบบัญชีและข้อมูลของคุณได้ ส่งข้อความหาเราที่ {page} พร้อมชื่อตัวละคร เราอาจขอให้ยืนยันในเกมก่อนว่าเป็นเจ้าของบัญชีจริง']],
    ['ผู้เล่นที่ยังไม่บรรลุนิติภาวะ', ['ควรได้รับอนุญาตจากผู้ปกครองก่อนเล่นและก่อนซื้อของในเกม']],
    ['การเปลี่ยนแปลงและการติดต่อ', ['ถ้านโยบายนี้เปลี่ยน เราจะแก้ที่หน้านี้พร้อมวันที่ใหม่ มีคำถามติดต่อทีมงาน God Class Online ได้ที่ {page}']],
  ],
  en: [
    ['What we keep', [
      'Account: the account name you choose, and your password turned into a one-way code. Our team cannot read your password. We do not ask for your real name, email or phone number',
      'Characters and play: character names, levels, items, friends, guild, trades and diamonds, as well as play time and boss fight results',
      'IP addresses and security notes, such as abnormal commands or advertising, to prevent cheating and abuse',
      'World chat, map chat and chat room names: our team can see the latest messages to keep things in order. Messages that look like spam or advertising may be stored with the security records. Whispers, party, guild, nearby and chat room messages are not shown to the team' ]],
    ['If you sign in with Google', [
      'We ask Google only for an ID number that tells us you are the same person (the openid permission). We do not ask for or receive your email, name, picture, contacts or Google password',
      'That number is turned into a one-way code before it is stored. It is used only to let you back into your own game account, and is not passed on to anyone',
      'You can disconnect the game at any time in your Google Account, under connections to third-party apps. The code we stored remains until you ask us to delete it' ]],
    ['What we use it for', ['To run the game and save your progress, prevent cheating, fix problems and balance the game. We do not sell your data and do not use it for advertising']],
    ['What other players see', ['Your character name, level, class, equipment, guild, online status, current map and what you write in chat. Guild members also see when you were last online. The account name you log in with is not shown to other players']],
    ['What is stored in your browser', ['A key so you do not have to log in every time, your game settings, your language, and a short-lived cookie while you sign in with Google. There are no advertising or tracking cookies']],
    ['Other services involved', [
      'The game server is rented from DigitalOcean, and the game data is stored there',
      'Google is involved when you choose to sign in with Google, and when the website shows YouTube clips',
      'We disclose data to authorities only when the law requires it' ]],
    ['How long we keep it', [
      'Accounts and characters: for as long as you have your account, including login records that hold your IP address in coded form',
      'Guests who do not return: deleted after 90 days, or after 30 days if no character was created',
      'Details of play time and boss fights: 14 days, except the record for each boss, which includes a character name',
      'Diamond top-ups, cards used and purchases: kept as transaction records, which may remain after an account is deleted',
      'Player IP addresses and security records: 30 days after they were last seen. Blocked addresses are kept until the block is lifted. The latest 300 entries of the team action log may still contain account names or addresses',
      'Server logs, which may contain account names or IP addresses: kept in limited space and replaced by newer entries',
      'Backups: the latest 14 files. Deleted data disappears from backups as old files are replaced' ]],
    ['Your rights', ['You can ask to see, correct or delete your account and data. Message us at {page} with your character name. We may ask you to confirm in the game that the account is yours']],
    ['Players who are minors', ['Please get permission from a parent or guardian before playing and before buying anything in the game']],
    ['Changes and contact', ['If this policy changes, we will update this page with a new date. For questions, contact the God Class Online team at {page}']],
  ],
  zh: [
    ['我们保存的信息', [
      '账号：你设置的账号名，以及经过不可逆加密处理的密码。团队无法读取你的密码。我们不要求提供真实姓名、邮箱或电话',
      '角色与游玩：角色名、等级、道具、好友、公会、交易和钻石，以及游玩时间和首领战结果',
      'IP地址和安全记录，例如异常指令或发布广告，用于防止作弊和骚扰',
      '世界聊天、地图聊天和聊天室名称：团队可以看到最近的消息以维持秩序。疑似骚扰或广告的消息可能会与安全记录一起保存。私聊、队伍、公会、附近以及聊天室内的消息不会显示给团队' ]],
    ['使用Google登录时', [
      '我们只向Google请求一个用来确认是同一个人的编号（openid权限）。我们不请求也不会收到你的邮箱、姓名、头像、联系人或Google密码',
      '该编号会先转换为不可逆的代码再保存，仅用于让你回到自己的游戏账号，不会转交给任何人',
      '你可以随时在Google账号的第三方应用关联设置中取消关联。我们保存的代码会保留到你要求删除为止' ]],
    ['信息的用途', ['用于运行游戏、保存进度、防止作弊、修复问题和调整平衡。我们不出售你的数据，也不将其用于广告']],
    ['其他玩家能看到什么', ['角色名、等级、职业、装备、公会、在线状态、所在地图，以及你在聊天中输入的内容。公会成员还能看到你最近的在线时间。用于登录的账号名不会显示给其他玩家']],
    ['保存在你浏览器中的内容', ['免去每次登录的密钥、游戏设置、所选语言，以及使用Google登录时的短期Cookie。没有广告或跟踪Cookie']],
    ['涉及的其他服务', [
      '游戏服务器租用自DigitalOcean，游戏数据保存在那里',
      '当你选择使用Google登录，以及网站显示YouTube视频时，会涉及Google',
      '只有在法律要求时，我们才会向政府机关提供数据' ]],
    ['保存多久', [
      '账号和角色：在你拥有账号期间一直保存，包括含有已转换IP地址的登录记录',
      '不再回来的游客：90天后删除，未创建角色的为30天',
      '游玩时间和首领战的详细记录：14天，但每个首领的最佳纪录（含角色名）除外',
      '钻石充值、充值卡使用和购买记录：作为交易凭证保存，删除账号后仍可能保留',
      '玩家IP地址和安全记录：最后一次出现后30天。被封禁的地址会保存到解除封禁为止。团队操作日志的最近300条记录中可能仍包含账号名或地址',
      '服务器运行日志（可能包含账号名或IP地址）：保存空间有限，会被新的记录替换',
      '备份：保留最近14个文件。已删除的数据会随旧文件被替换而从备份中消失' ]],
    ['你的权利', ['你可以要求查看、更正或删除你的账号和数据。请在 {page} 给我们发消息并附上角色名。我们可能会请你在游戏中确认账号归你所有']],
    ['未成年玩家', ['游玩以及在游戏中购买任何物品之前，请先取得家长或监护人的同意']],
    ['变更与联系', ['如果本政策有变更，我们会在此页面更新并注明新日期。如有疑问，请通过 {page} 联系God Class Online团队']],
  ],
};
