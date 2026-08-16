// 交易意向订单：我想要（购买）/ 我想置换
const express = require('express')
const db = require('../db')
const { auth } = require('../utils/auth')
const { push } = require('../ws')

const router = express.Router()

const STATUS_MAP = { pending: '待确认', accepted: '已接受', done: '已完成', canceled: '已取消' }

function orderToItem(row) {
  if (!row) return null
  return {
    id: row.id,
    goods_id: row.goods_id,
    type: row.type,
    message: row.message,
    status: row.status,
    status_text: STATUS_MAP[row.status] || row.status,
    created_at: row.created_at,
    goods: {
      id: row.goods_id,
      title: row.goods_title,
      images: row.goods_images ? JSON.parse(row.goods_images) : [],
      mode: row.goods_mode,
      price: row.goods_price
    },
    other: {
      id: row.other_id,
      nickname: row.other_nickname,
      avatar: row.other_avatar
    }
  }
}

// POST /api/orders  发起交易意向 { goodsId, type: buy|exchange, message? }
router.post('/', auth, (req, res) => {
  const b = req.body || {}
  const goodsId = Number(b.goodsId)
  const type = b.type === 'exchange' ? 'exchange' : 'buy'
  const message = String(b.message || '').trim()

  const goods = db.prepare("SELECT * FROM goods WHERE id = ? AND status != 'deleted'").get(goodsId)
  if (!goods) return res.fail('物品不存在', 404, 404)
  if (goods.status === 'sold') return res.fail('该物品已售出')
  if (goods.status !== 'on') return res.fail('该物品已下架')
  if (goods.user_id === req.user.id) return res.fail('不能对自己的物品发起交易')

  // 检查是否有进行中的订单
  const exists = db.prepare(
    "SELECT id FROM orders WHERE goods_id = ? AND buyer_id = ? AND status IN ('pending','accepted')"
  ).get(goodsId, req.user.id)
  if (exists) return res.fail('你已对该物品发起过交易意向')

  const info = db.prepare('INSERT INTO orders (goods_id, buyer_id, seller_id, type, message) VALUES (?,?,?,?,?)')
    .run(goodsId, req.user.id, goods.user_id, type, message)

  // 自动给卖家发送一条消息
  const base = type === 'exchange'
    ? '我想用我的闲置物品交换你的《' + goods.title + '》，可以聊聊吗？'
    : '我想入手你的《' + goods.title + '》，怎么联系你？'
  const content = message ? base + '（' + message + '）' : base
  const msgInfo = db.prepare('INSERT INTO messages (from_id, to_id, content, goods_id, read) VALUES (?,?,?,?,0)')
    .run(req.user.id, goods.user_id, content, goodsId)
  const msgRow = db.getMessage(msgInfo.lastInsertRowid)
  push(goods.user_id, { type: 'message', data: msgRow })

  res.ok({ id: info.lastInsertRowid })
})

// GET /api/orders/bought  我买到的（含置换）
router.get('/bought', auth, (req, res) => {
  const rows = db.prepare(
    'SELECT o.*, g.title AS goods_title, g.images AS goods_images, g.mode AS goods_mode, g.price AS goods_price, ' +
    'u.id AS other_id, u.nickname AS other_nickname, u.avatar AS other_avatar ' +
    'FROM orders o JOIN goods g ON g.id = o.goods_id JOIN users u ON u.id = o.seller_id ' +
    'WHERE o.buyer_id = ? ORDER BY o.id DESC'
  ).all(req.user.id)
  res.ok(rows.map(orderToItem))
})

// GET /api/orders/sold  我卖出的
router.get('/sold', auth, (req, res) => {
  const rows = db.prepare(
    'SELECT o.*, g.title AS goods_title, g.images AS goods_images, g.mode AS goods_mode, g.price AS goods_price, ' +
    'u.id AS other_id, u.nickname AS other_nickname, u.avatar AS other_avatar ' +
    'FROM orders o JOIN goods g ON g.id = o.goods_id JOIN users u ON u.id = o.buyer_id ' +
    'WHERE o.seller_id = ? ORDER BY o.id DESC'
  ).all(req.user.id)
  res.ok(rows.map(orderToItem))
})

// PUT /api/orders/:id/status  { action: accept | done | cancel }
router.put('/:id/status', auth, (req, res) => {
  const id = Number(req.params.id)
  const action = String((req.body || {}).action || '')
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
  if (!order) return res.fail('订单不存在', 404, 404)

  const me = req.user.id
  const isSeller = order.seller_id === me
  const isBuyer = order.buyer_id === me
  if (!isSeller && !isBuyer) return res.fail('没有操作权限', 403, 403)

  let status = null
  if (action === 'accept') {
    if (!isSeller) return res.fail('只有卖家可以接受交易', 403, 403)
    if (order.status !== 'pending') return res.fail('当前状态不可接受')
    status = 'accepted'
  } else if (action === 'done') {
    if (!isSeller) return res.fail('只有卖家可以确认完成', 403, 403)
    if (!['pending', 'accepted'].includes(order.status)) return res.fail('当前状态不可完成')
    status = 'done'
    db.prepare("UPDATE goods SET status='sold' WHERE id=?").run(order.goods_id)
  } else if (action === 'cancel') {
    if (!['pending', 'accepted'].includes(order.status)) return res.fail('当前状态不可取消')
    status = 'canceled'
  } else {
    return res.fail('操作不合法')
  }

  db.prepare('UPDATE orders SET status=? WHERE id=?').run(status, id)
  res.ok({ id, status })
})

module.exports = router
