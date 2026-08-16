// SQLite 数据库初始化 + 种子数据
// 优先使用 better-sqlite3；若原生模块不可用则回退 Node 22.5+ 内置 node:sqlite
const fs = require('fs')
const path = require('path')
const bcrypt = require('bcryptjs')
const config = require('./config')

fs.mkdirSync(path.dirname(config.DB_PATH), { recursive: true })
fs.mkdirSync(config.UPLOAD_DIR, { recursive: true })
fs.mkdirSync(path.join(config.PUBLIC_DIR, 'placeholders'), { recursive: true })

let db
try {
  const Database = require('better-sqlite3')
  db = new Database(config.DB_PATH)
} catch (e) {
  const { DatabaseSync } = require('node:sqlite')
  db = new DatabaseSync(config.DB_PATH)
  console.log('[db] better-sqlite3 不可用，已回退到 node:sqlite 内置模块')
}

db.exec('PRAGMA journal_mode = WAL')

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT NOT NULL UNIQUE,
  password    TEXT NOT NULL,
  nickname    TEXT NOT NULL,
  avatar      TEXT NOT NULL DEFAULT 'placeholders/avatar-default.png',
  college     TEXT NOT NULL DEFAULT '',
  gender      TEXT NOT NULL DEFAULT '保密',
  bio         TEXT NOT NULL DEFAULT '',
  role        TEXT NOT NULL DEFAULT 'student',
  created_at  TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS goods (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id        INTEGER NOT NULL,
  title          TEXT NOT NULL,
  category       TEXT NOT NULL DEFAULT 'other',
  mode           TEXT NOT NULL DEFAULT 'sell',
  price          REAL NOT NULL DEFAULT 0,
  want_exchange  TEXT NOT NULL DEFAULT '',
  description    TEXT NOT NULL DEFAULT '',
  images         TEXT NOT NULL DEFAULT '[]',
  location       TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'on',
  off_reason     TEXT NOT NULL DEFAULT '',
  views          INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_goods_status ON goods(status);
CREATE INDEX IF NOT EXISTS idx_goods_category ON goods(category);

CREATE TABLE IF NOT EXISTS favorites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  goods_id   INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, goods_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  from_id    INTEGER NOT NULL,
  to_id      INTEGER NOT NULL,
  content    TEXT NOT NULL,
  goods_id   INTEGER,
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_messages_pair ON messages(from_id, to_id);

CREATE TABLE IF NOT EXISTS orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  goods_id   INTEGER NOT NULL,
  buyer_id   INTEGER NOT NULL,
  seller_id  INTEGER NOT NULL,
  type       TEXT NOT NULL DEFAULT 'buy',
  message    TEXT NOT NULL DEFAULT '',
  status     TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON orders(seller_id);
`)

// 获取单条消息（带物品标题/图片）
db.getMessage = function (id) {
  return db.prepare(
    'SELECT m.*, ' +
    '(SELECT title FROM goods WHERE id = m.goods_id) AS goods_title, ' +
    '(SELECT images FROM goods WHERE id = m.goods_id) AS goods_images, ' +
    '(SELECT mode FROM goods WHERE id = m.goods_id) AS goods_mode ' +
    'FROM messages m WHERE m.id = ?'
  ).get(id)
}

// 公开的用户信息（不含密码）
db.publicUser = function (id) {
  const u = db.prepare('SELECT id, username, nickname, avatar, college, gender, bio, role, created_at FROM users WHERE id = ?').get(id)
  return u || null
}

// ---------- 种子数据 ----------
function seedIfEmpty() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  if (userCount > 0) return

  const demoUsers = [
    { username: 'admin',    password: 'admin123', nickname: '平台管理员', college: '信息化中心',   role: 'admin',  avatar: 'placeholders/avatar-default.png', bio: '负责平台日常维护，违规物品会及时处理' },
    { username: 'xiaolin',  password: '123456',  nickname: '林小满',  college: '设计艺术学院', role: 'student', avatar: 'placeholders/avatar-1.png', bio: '大三学姐，宿舍断舍离中' },
    { username: 'xiaoyu',   password: '123456',  nickname: '余小鱼',  college: '外国语学院',   role: 'student', avatar: 'placeholders/avatar-2.png', bio: '闲置交换爱好者' },
    { username: 'chenqiang', password: '123456', nickname: '陈小强',  college: '计算机学院',   role: 'student', avatar: 'placeholders/avatar-3.png', bio: '数码控，装备常更新' },
    { username: 'wangxuejie', password: '123456', nickname: '王学姐', college: '经济管理学院', role: 'student', avatar: 'placeholders/avatar-4.png', bio: '考研上岸，出全套资料' },
    { username: 'laowang',  password: '123456',  nickname: '老王',    college: '机电学院',     role: 'student', avatar: 'placeholders/avatar-5.png', bio: '爱运动的理工男' },
    { username: 'mumu',     password: '123456',  nickname: '木木',    college: '文学院',       role: 'student', avatar: 'placeholders/avatar-6.png', bio: '换书换一切' }
  ]

  const insertUser = db.prepare('INSERT INTO users (username, password, nickname, college, role, avatar, bio) VALUES (?,?,?,?,?,?,?)')
  const ids = {}
  for (const u of demoUsers) {
    const info = insertUser.run(u.username, bcrypt.hashSync(u.password, 10), u.nickname, u.college, u.role, u.avatar, u.bio)
    ids[u.username] = info.lastInsertRowid
  }

  const demoGoods = [
    { uid: 'xiaolin',  title: 'iPad 2021 64G 九成新',        category: 'digital', mode: 'sell',      price: 1599, want: '', location: '东区学生公寓', images: ['placeholders/img-1.png'], desc: '自用一年，贴膜带壳无磕碰，配原装充电器，考研看网课神器，毕业出。' },
    { uid: 'wangxuejie', title: '高等数学+线代教材全套',      category: 'book',    mode: 'sell',      price: 25,   want: '', location: '图书馆一楼', images: ['placeholders/img-2.png'], desc: '同济版高数上下册+线代，笔记工整，部分习题有做题痕迹，便宜出给学弟学妹。' },
    { uid: 'chenqiang', title: 'AirPods 2代 蓝牙耳机',        category: 'digital', mode: 'sell',      price: 320,  want: '', location: '西区学生公寓', images: ['placeholders/img-3.png'], desc: '用了半年，升级三代所以出，音质正常，盒子有轻微划痕，送保护套。' },
    { uid: 'laowang',   title: '捷安特山地自行车',            category: 'sport',   mode: 'sell',      price: 450,  want: '', location: '体育馆车棚',   images: ['placeholders/img-4.png'], desc: '24速山地车，骑行顺滑，刹车灵敏，校园代步神器，毕业转让，可现场试骑。' },
    { uid: 'xiaoyu',    title: '宿舍护眼LED台灯',             category: 'life',    mode: 'exchange', price: 0,    want: '想换一个小风扇或者桌面收纳箱', location: '东区学生公寓', images: ['placeholders/img-5.png'], desc: '三档调光护眼台灯，几乎全新，宿舍用不上了，以物换物。' },
    { uid: 'wangxuejie', title: '考研英语全套资料',            category: 'book',    mode: 'exchange', price: 0,    want: '想换专业课笔记或政治资料', location: '图书馆一楼', images: ['placeholders/img-6.png'], desc: '英语一+英语二真题、作文模板、单词书，已上岸，全部打包换。' },
    { uid: 'chenqiang', title: '87键机械键盘 青轴',           category: 'digital', mode: 'sell',      price: 120,  want: '', location: '西区学生公寓', images: ['placeholders/img-7.png'], desc: 'IKBC 87键青轴，手感清脆，键帽无打油，宿舍用太吵所以出。' },
    { uid: 'mumu',      title: '尤克里里 23寸 入门款',         category: 'other',   mode: 'exchange', price: 0,    want: '想换蓝牙音箱或者手账本', location: '学生活动中心', images: ['placeholders/img-8.png'], desc: '社团活动买的，弹了一个月就闲置了，音色不错，适合入门，换点别的。' },
    { uid: 'laowang',   title: '威尔逊网球拍',                category: 'sport',   mode: 'sell',      price: 90,   want: '', location: '体育馆',       images: ['placeholders/img-9.png'], desc: 'Wilson 入门拍，拍面大容错高，手柄缠了新吸汗带，送两颗球。' },
    { uid: 'xiaolin',   title: '24寸1080P显示器',             category: 'digital', mode: 'sell',      price: 380,  want: '', location: '东区学生公寓', images: ['placeholders/img-10.png'], desc: 'IPS面板色彩好，宿舍外接笔记本学习用，无坏点，毕业出。' },
    { uid: 'xiaoyu',    title: '美宝莲眼影盘 全新未拆',        category: 'beauty',  mode: 'sell',      price: 45,   want: '', location: '西区学生公寓', images: ['placeholders/img-11.png'], desc: '朋友送的色号不适合自己，全新未拆封，小票丢了所以便宜出。' },
    { uid: 'mumu',      title: '膳魔师保温杯 500ml',           category: 'life',    mode: 'exchange', price: 0,    want: '想换两本小说或一盒水彩', location: '第二食堂',     images: ['placeholders/img-12.png'], desc: '保温效果很好，就是颜色不喜欢了，置换优先。' }
  ]

  const insertGoods = db.prepare(
    'INSERT INTO goods (user_id, title, category, mode, price, want_exchange, description, images, location, status, views) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
  )
  for (const g of demoGoods) {
    const views = 30 + Math.floor(Math.random() * 200)
    insertGoods.run(ids[g.uid], g.title, g.category, g.mode, g.price, g.want, g.desc, JSON.stringify(g.images), g.location, 'on', views)
  }

  console.log('')
  console.log('══════════════════════════════════════════════')
  console.log('  已初始化演示数据（首次启动）')
  console.log('  管理员账号：admin / admin123')
  console.log('  学生账号：xiaolin / 123456（等 6 个）')
  console.log('══════════════════════════════════════════════')
  console.log('')
}

seedIfEmpty()

module.exports = db
