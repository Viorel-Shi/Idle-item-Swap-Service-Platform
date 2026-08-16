// 基础后台：数据统计 / 物品列表 / 违规下架
const express = require('express')
const db = require('../db')
const { auth, adminOnly } = require('../utils/auth')

const router = express.Router()
router.use(auth, adminOnly)

const STATUS_TEXT = { on: '在售', off: '已下架', sold: '已售出', deleted: '已删除' }

// GET /api/admin/stats
router.get('/stats', (req, res) => {
  const users = db.prepare('SELECT COUNT(*) AS c FROM users').get().c
  const goods = db.prepare("SELECT COUNT(*) AS c FROM goods WHERE status != 'deleted'").get().c
  const onGoods = db.prepare("SELECT COUNT(*) AS c FROM goods WHERE status = 'on'").get().c
  const offGoods = db.prepare("SELECT COUNT(*) AS c FROM goods WHERE status = 'off'").get().c
  const orders = db.prepare('SELECT COUNT(*) AS c FROM orders').get().c
  const todayGoods = db.prepare("SELECT COUNT(*) AS c FROM goods WHERE date(created_at) = date('now','localtime')").get().c
  res.ok({ users, goods, onGoods, offGoods, orders, todayGoods })
})

// GET /api/admin/goods  query: keyword, status, page, pageSize
router.get('/goods', (req, res) => {
  const q = req.query || {}
  const page = Math.max(1, parseInt(q.page) || 1)
  const pageSize = Math.min(50, Math.max(1, parseInt(q.pageSize) || 20))
  const offset = (page - 1) * pageSize

  let where = "g.status != 'deleted'"
  const params = []
  if (q.keyword) {
    where += ' AND (g.title LIKE ? OR u.nickname LIKE ?)'
    const kw = '%' + String(q.keyword).trim() + '%'
    params.push(kw, kw)
  }
  if (q.status && ['on', 'off', 'sold'].includes(q.status)) {
    where += ' AND g.status = ?'
    params.push(q.status)
  }

  const total = db.prepare('SELECT COUNT(*) AS c FROM goods g LEFT JOIN users u ON u.id = g.user_id WHERE ' + where).get(...params).c
  const rows = db.prepare(
    'SELECT g.*, u.nickname AS seller_nickname FROM goods g LEFT JOIN users u ON u.id = g.user_id WHERE ' + where +
    ' ORDER BY g.id DESC LIMIT ? OFFSET ?'
  ).all(...params, pageSize, offset)

  res.ok({
    list: rows.map(r => ({
      ...r,
      images: (() => { try { return JSON.parse(r.images || '[]') } catch (e) { return [] } })(),
      status_text: STATUS_TEXT[r.status] || r.status
    })),
    total,
    hasMore: offset + rows.length < total
  })
})

// PUT /api/admin/goods/:id/status  下架（需原因）/ 恢复上架
router.put('/goods/:id/status', (req, res) => {
  const id = Number(req.params.id)
  const goods = db.prepare('SELECT * FROM goods WHERE id = ?').get(id)
  if (!goods || goods.status === 'deleted') return res.fail('物品不存在', 404, 404)

  const status = String((req.body || {}).status || '')
  const reason = String((req.body || {}).reason || '').trim()
  if (!['on', 'off'].includes(status)) return res.fail('状态不合法')
  if (status === 'off' && !reason) return res.fail('请填写违规下架原因')

  db.prepare("UPDATE goods SET status=?, off_reason=?, updated_at=datetime('now','localtime') WHERE id=?")
    .run(status, status === 'off' ? reason : '', id)

  res.ok({ id, status, reason: status === 'off' ? reason : '' })
})

module.exports = router
