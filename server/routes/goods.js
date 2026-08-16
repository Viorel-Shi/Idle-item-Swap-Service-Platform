// 商品：列表 / 详情 / 发布 / 编辑 / 状态 / 收藏 / 我的发布
const express = require('express')
const db = require('../db')
const { auth, authOptional } = require('../utils/auth')

const router = express.Router()

const CATEGORIES = ['digital', 'book', 'life', 'cloth', 'sport', 'beauty', 'other']

function safeParse(s) {
  try { const arr = JSON.parse(s || '[]'); return Array.isArray(arr) ? arr : [] } catch (e) { return [] }
}

function toListItem(row) {
  if (!row) return null
  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    category: row.category,
    mode: row.mode,
    price: row.price,
    want_exchange: row.want_exchange,
    description: row.description,
    images: safeParse(row.images),
    location: row.location,
    status: row.status,
    off_reason: row.off_reason,
    views: row.views,
    created_at: row.created_at,
    seller: {
      id: row.seller_id,
      nickname: row.seller_nickname,
      avatar: row.seller_avatar,
      college: row.seller_college
    }
  }
}

const SELLER_FIELDS = 'u.id AS seller_id, u.nickname AS seller_nickname, u.avatar AS seller_avatar, u.college AS seller_college'

// GET /api/goods  首页列表（筛选/搜索/排序/只看置换）
// query: keyword, category, sort(new|price_asc|price_desc), exchangeOnly, page, pageSize
router.get('/', (req, res) => {
  const q = req.query || {}
  const page = Math.max(1, parseInt(q.page) || 1)
  const pageSize = Math.min(50, Math.max(1, parseInt(q.pageSize) || 10))
  const offset = (page - 1) * pageSize

  let where = "g.status = 'on'"
  const params = []

  if (q.keyword) {
    where += ' AND (g.title LIKE ? OR g.description LIKE ?)'
    const kw = '%' + String(q.keyword).trim() + '%'
    params.push(kw, kw)
  }
  if (q.category && q.category !== 'all' && CATEGORIES.includes(q.category)) {
    where += ' AND g.category = ?'
    params.push(q.category)
  }
  if (q.exchangeOnly === '1' || q.exchangeOnly === 'true') {
    where += " AND g.mode = 'exchange'"
  }

  let order = 'g.id DESC'
  if (q.sort === 'price_asc') order = 'g.price ASC, g.id DESC'
  else if (q.sort === 'price_desc') order = 'g.price DESC, g.id DESC'

  const total = db.prepare('SELECT COUNT(*) AS c FROM goods g WHERE ' + where).get(...params).c
  const rows = db.prepare(
    'SELECT g.*, ' + SELLER_FIELDS + ' FROM goods g LEFT JOIN users u ON u.id = g.user_id WHERE ' + where +
    ' ORDER BY ' + order + ' LIMIT ? OFFSET ?'
  ).all(...params, pageSize, offset)

  res.ok({
    list: rows.map(toListItem),
    total,
    page,
    pageSize,
    hasMore: offset + rows.length < total
  })
})

// GET /api/goods/my  我的发布（全部状态）
router.get('/my', auth, (req, res) => {
  const rows = db.prepare(
    "SELECT g.*, " + SELLER_FIELDS + " FROM goods g LEFT JOIN users u ON u.id = g.user_id WHERE g.user_id = ? AND g.status != 'deleted' ORDER BY g.id DESC"
  ).all(req.user.id)
  res.ok(rows.map(toListItem))
})

// GET /api/goods/favorites  我的收藏
router.get('/favorites', auth, (req, res) => {
  const rows = db.prepare(
    'SELECT g.*, f.created_at AS fav_time, ' + SELLER_FIELDS +
    ' FROM favorites f JOIN goods g ON g.id = f.goods_id LEFT JOIN users u ON u.id = g.user_id ' +
    'WHERE f.user_id = ? ORDER BY f.id DESC'
  ).all(req.user.id)
  res.ok(rows.map(toListItem))
})

// GET /api/goods/:id  详情
router.get('/:id', authOptional, (req, res) => {
  const id = Number(req.params.id)
  db.prepare('UPDATE goods SET views = views + 1 WHERE id = ?').run(id)
  const row = db.prepare(
    "SELECT g.*, " + SELLER_FIELDS + " FROM goods g LEFT JOIN users u ON u.id = g.user_id WHERE g.id = ? AND g.status != 'deleted'"
  ).get(id)
  if (!row) return res.fail('物品不存在或已删除', 404, 404)

  const item = toListItem(row)
  if (req.user) {
    const fav = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND goods_id = ?').get(req.user.id, id)
    item.is_favorite = fav ? 1 : 0
  }
  res.ok(item)
})

// POST /api/goods  发布
router.post('/', auth, (req, res) => {
  const b = req.body || {}
  const title = String(b.title || '').trim()
  const category = CATEGORIES.includes(b.category) ? b.category : 'other'
  const mode = b.mode === 'exchange' ? 'exchange' : 'sell'
  const price = Number(b.price) || 0
  const wantExchange = String(b.wantExchange || '').trim()
  const description = String(b.description || '').trim()
  const location = String(b.location || '').trim() || '校内'
  let images = Array.isArray(b.images) ? b.images : []
  images = images.filter(i => typeof i === 'string' && i.length > 0 && i.length < 200).slice(0, 9)

  if (!title || title.length > 50) return res.fail('请填写物品名称（50字以内）')
  if (images.length === 0) return res.fail('请至少上传一张物品图片')
  if (description.length > 500) return res.fail('描述不超过500字')
  if (wantExchange.length > 100) return res.fail('置换意向不超过100字')
  if (mode === 'sell' && (!price || price <= 0)) return res.fail('出售模式请填写价格')
  if (mode === 'sell' && price > 999999) return res.fail('价格超出范围')
  if (mode === 'exchange' && !wantExchange) return res.fail('置换模式请填写想换什么')

  const info = db.prepare(
    'INSERT INTO goods (user_id, title, category, mode, price, want_exchange, description, images, location) VALUES (?,?,?,?,?,?,?,?,?)'
  ).run(req.user.id, title, category, mode, mode === 'sell' ? price : 0, wantExchange, description, JSON.stringify(images), location)

  res.ok({ id: info.lastInsertRowid })
})

// PUT /api/goods/:id  编辑（仅本人）
router.put('/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const goods = db.prepare('SELECT * FROM goods WHERE id = ?').get(id)
  if (!goods || goods.status === 'deleted') return res.fail('物品不存在', 404, 404)
  if (goods.user_id !== req.user.id) return res.fail('只能编辑自己发布的物品', 403, 403)

  const b = req.body || {}
  const title = String(b.title || '').trim()
  const category = CATEGORIES.includes(b.category) ? b.category : 'other'
  const mode = b.mode === 'exchange' ? 'exchange' : 'sell'
  const price = Number(b.price) || 0
  const wantExchange = String(b.wantExchange || '').trim()
  const description = String(b.description || '').trim()
  const location = String(b.location || '').trim() || '校内'
  let images = Array.isArray(b.images) ? b.images : []
  images = images.filter(i => typeof i === 'string' && i.length > 0 && i.length < 200).slice(0, 9)

  if (!title || title.length > 50) return res.fail('请填写物品名称（50字以内）')
  if (images.length === 0) return res.fail('请至少上传一张物品图片')
  if (mode === 'sell' && (!price || price <= 0)) return res.fail('出售模式请填写价格')
  if (mode === 'exchange' && !wantExchange) return res.fail('置换模式请填写想换什么')

  db.prepare(
    "UPDATE goods SET title=?, category=?, mode=?, price=?, want_exchange=?, description=?, images=?, location=?, updated_at=datetime('now','localtime') WHERE id=?"
  ).run(title, category, mode, mode === 'sell' ? price : 0, wantExchange, description, JSON.stringify(images), location, id)

  res.ok({ id })
})

// PUT /api/goods/:id/status  上下架/售出（本人或管理员）
router.put('/:id/status', auth, (req, res) => {
  const id = Number(req.params.id)
  const goods = db.prepare('SELECT * FROM goods WHERE id = ?').get(id)
  if (!goods || goods.status === 'deleted') return res.fail('物品不存在', 404, 404)

  const isOwner = goods.user_id === req.user.id
  const isAdmin = req.user.role === 'admin'
  if (!isOwner && !isAdmin) return res.fail('没有操作权限', 403, 403)

  const status = String((req.body || {}).status || '')
  const reason = String((req.body || {}).reason || '').trim()
  if (!['on', 'off', 'sold'].includes(status)) return res.fail('状态不合法')

  if (isAdmin && !isOwner) {
    // 管理员：仅允许下架 / 恢复上架
    if (status === 'sold') return res.fail('管理员不能标记售出')
    if (status === 'off' && !reason) return res.fail('请填写下架原因')
  }
  if (!isAdmin && status === 'off') {
    // 普通用户下架自己物品，无需原因
  }

  db.prepare("UPDATE goods SET status=?, off_reason=?, updated_at=datetime('now','localtime') WHERE id=?")
    .run(status, status === 'off' ? reason : '', id)
  res.ok({ id, status })
})

// DELETE /api/goods/:id  删除（本人或管理员，软删除）
router.delete('/:id', auth, (req, res) => {
  const id = Number(req.params.id)
  const goods = db.prepare('SELECT * FROM goods WHERE id = ?').get(id)
  if (!goods) return res.fail('物品不存在', 404, 404)
  if (goods.user_id !== req.user.id && req.user.role !== 'admin') return res.fail('没有操作权限', 403, 403)

  db.prepare("UPDATE goods SET status='deleted' WHERE id=?").run(id)
  res.ok({ id })
})

// POST /api/goods/:id/favorite  收藏/取消收藏
router.post('/:id/favorite', auth, (req, res) => {
  const id = Number(req.params.id)
  const goods = db.prepare("SELECT * FROM goods WHERE id = ? AND status != 'deleted'").get(id)
  if (!goods) return res.fail('物品不存在', 404, 404)

  const exists = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND goods_id = ?').get(req.user.id, id)
  if (exists) {
    db.prepare('DELETE FROM favorites WHERE id = ?').run(exists.id)
    res.ok({ favorited: false })
  } else {
    db.prepare('INSERT INTO favorites (user_id, goods_id) VALUES (?,?)').run(req.user.id, id)
    res.ok({ favorited: true })
  }
})

module.exports = router
