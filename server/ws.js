// WebSocket 即时聊天（/ws?token=xxx）
const { WebSocketServer } = require('ws')
const jwt = require('jsonwebtoken')
const config = require('./config')
const db = require('./db')

// userId -> Set<ws>
const clients = new Map()

function attachWebSocket(server) {
  const wss = new WebSocketServer({ noServer: true })

  server.on('upgrade', (req, socket, head) => {
    let url
    try { url = new URL(req.url, 'http://localhost') } catch (e) { socket.destroy(); return }
    if (url.pathname !== '/ws') return
    const token = url.searchParams.get('token') || ''
    let payload
    try { payload = jwt.verify(token, config.JWT_SECRET) } catch (e) { socket.destroy(); return }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req, payload))
  })

  wss.on('connection', (ws, req, payload) => {
    const uid = payload.id
    if (!clients.has(uid)) clients.set(uid, new Set())
    clients.get(uid).add(ws)

    ws.on('message', data => handleMessage(uid, ws, data))
    ws.on('close', () => {
      const set = clients.get(uid)
      if (set) {
        set.delete(ws)
        if (set.size === 0) clients.delete(uid)
      }
    })
    ws.on('error', () => {})
  })
}

function handleMessage(uid, ws, raw) {
  let msg
  try { msg = JSON.parse(raw.toString()) } catch (e) { return }

  if (msg.type === 'ping') return sendTo(ws, { type: 'pong' })

  if (msg.type === 'send') {
    const to = Number(msg.to)
    const content = String(msg.content || '').trim()
    if (!to || !content) return
    const target = db.prepare('SELECT id FROM users WHERE id = ?').get(to)
    if (!target) return
    const goodsId = msg.goodsId ? Number(msg.goodsId) : null
    const info = db.prepare('INSERT INTO messages (from_id, to_id, content, goods_id, read) VALUES (?,?,?,?,0)')
      .run(uid, to, content, goodsId)
    const row = db.getMessage(info.lastInsertRowid)
    const payload = { type: 'message', data: row }
    push(to, payload)
    sendTo(ws, { type: 'sent', clientId: msg.clientId || '', data: row })
  }
}

// 向指定用户的全部连接推送
function push(uid, payload) {
  const set = clients.get(uid)
  if (set) set.forEach(ws => sendTo(ws, payload))
}

function sendTo(ws, payload) {
  if (ws.readyState === 1) {
    try { ws.send(JSON.stringify(payload)) } catch (e) {}
  }
}

module.exports = { attachWebSocket, push }
