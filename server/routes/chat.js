// 私信聊天：会话列表 / 历史消息 / 发送 / 已读
const express = require('express')
const db = require('../db')
const { auth } = require('../utils/auth')
const { push } = require('../ws')

const router = express.Router()

// GET /api/chat/conversations  会话列表
router.get('/conversations', auth, (req, res) => {
  const me = req.user.id
  const rows = db.prepare(
    'SELECT m.* FROM messages m WHERE m.from_id = ? OR m.to_id = ? ORDER BY m.id DESC LIMIT 600'
  ).all(me, me)

  const map = new Map()
  for (const m of rows) {
    const otherId = m.from_id === me ? m.to_id : m.from_id
    if (!map.has(otherId)) map.set(otherId, m)
  }

  const result = []
  for (const [otherId, last] of map) {
    const other = db.prepare('SELECT id, nickname, avatar, college FROM users WHERE id = ?').get(otherId)
    if (!other) continue
    const unread = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE from_id = ? AND to_id = ? AND read = 0').get(otherId, me).c
    let goodsTitle = ''
    if (last.goods_id) {
      const g = db.prepare('SELECT title FROM goods WHERE id = ?').get(last.goods_id)
      if (g) goodsTitle = g.title
    }
    result.push({
      other,
      lastMessage: { id: last.id, content: last.content, goods_id: last.goods_id, goods_title: goodsTitle, created_at: last.created_at, from_id: last.from_id },
      unread
    })
  }
  result.sort((a, b) => b.lastMessage.id - a.lastMessage.id)
  res.ok(result)
})

// GET /api/chat/messages/:userId  与某人的聊天记录（自动标记已读）
router.get('/messages/:userId', auth, (req, res) => {
  const me = req.user.id
  const other = Number(req.params.userId)
  const partner = db.prepare('SELECT id, nickname, avatar, college FROM users WHERE id = ?').get(other)
  if (!partner) return res.fail('用户不存在', 404, 404)

  const rows = db.prepare(
    'SELECT * FROM messages WHERE (from_id = ? AND to_id = ?) OR (from_id = ? AND to_id = ?) ORDER BY id DESC LIMIT 200'
  ).all(me, other, other, me)
  rows.reverse()

  db.prepare('UPDATE messages SET read = 1 WHERE from_id = ? AND to_id = ? AND read = 0').run(other, me)

  res.ok({ list: rows, partner })
})

// POST /api/chat/messages  发送消息 { to, content, goodsId? }（HTTP 兜底，通常走 WebSocket）
router.post('/messages', auth, (req, res) => {
  const to = Number((req.body || {}).to)
  const content = String((req.body || {}).content || '').trim()
  const goodsId = (req.body || {}).goodsId ? Number((req.body || {}).goodsId) : null
  if (!to || !content) return res.fail('消息内容不能为空')
  if (content.length > 1000) return res.fail('消息过长')

  const target = db.prepare('SELECT id FROM users WHERE id = ?').get(to)
  if (!target) return res.fail('用户不存在', 404, 404)

  const info = db.prepare('INSERT INTO messages (from_id, to_id, content, goods_id, read) VALUES (?,?,?,?,0)')
    .run(req.user.id, to, content, goodsId)
  const row = db.getMessage(info.lastInsertRowid)

  push(to, { type: 'message', data: row })
  res.ok(row)
})

// POST /api/chat/read/:userId  将某人发来的消息全部标记已读
router.post('/read/:userId', auth, (req, res) => {
  const other = Number(req.params.userId)
  db.prepare('UPDATE messages SET read = 1 WHERE from_id = ? AND to_id = ? AND read = 0').run(other, req.user.id)
  res.ok(null)
})

// GET /api/chat/unread-total  未读消息总数（TabBar 角标）
router.get('/unread-total', auth, (req, res) => {
  const row = db.prepare('SELECT COUNT(*) AS c FROM messages WHERE to_id = ? AND read = 0').get(req.user.id)
  res.ok(row.c)
})

module.exports = router
