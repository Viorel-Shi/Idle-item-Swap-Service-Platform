// WS 通道在线 ping/pong 快速验证（可重复运行，无副作用）
const { WebSocket } = require('ws')
const BASE = 'http://127.0.0.1:3000'

async function getToken() {
  const res = await fetch(BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'xiaolin', password: '123456' })
  })
  return (await res.json()).data.token
}

async function main() {
  const token = await getToken()
  const ws = new WebSocket('ws://127.0.0.1:3000/ws?token=' + token)
  const timeout = setTimeout(() => { console.log('FAIL 超时未收到 pong'); process.exit(1) }, 8000)
  ws.on('open', () => {
    ws.send(JSON.stringify({ type: 'ping' }))
  })
  ws.on('message', d => {
    const msg = JSON.parse(d.toString())
    if (msg.type === 'pong') {
      clearTimeout(timeout)
      console.log('PASS WS ping/pong 实时通道正常')
      process.exit(0)
    }
  })
  ws.on('error', e => {
    clearTimeout(timeout)
    console.log('FAIL WS 连接失败: ' + e.message)
    process.exit(1)
  })
}
main()
