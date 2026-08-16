// WS 接收端测试工具：以指定用户身份连接 /ws，打印收到的消息
// 用法: node scripts/ws-receiver.js <token> [超时秒]
const { WebSocket } = require('ws')
const BASE = 'http://127.0.0.1:3000'

async function getToken(username, password) {
  const res = await fetch(BASE + '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
  const json = await res.json()
  return json.data.token
}

async function main() {
  const [username, password] = process.argv.slice(2)
  const token = await getToken(username || 'mumu', password || '123456')
  const ws = new WebSocket('ws://127.0.0.1:3000/ws?token=' + token)
  const timeout = setTimeout(() => {
    console.log('RESULT: no-message')
    process.exit(1)
  }, 20000)

  ws.on('open', () => console.log('WS-OPEN'))
  ws.on('message', data => {
    clearTimeout(timeout)
    console.log('WS-MESSAGE: ' + data.toString().slice(0, 300))
    process.exit(0)
  })
  ws.on('error', e => {
    console.log('WS-ERROR: ' + e.message)
    process.exit(1)
  })
}

main()
