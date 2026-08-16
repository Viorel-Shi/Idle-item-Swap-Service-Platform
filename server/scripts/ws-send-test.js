// WebSocket 发送通道测试：mumu 通过 WS 发送消息给 xiaolin
// 验证：1) 服务端落库 2) 推送给收件人 3) 发送者收到 sent 回执 4) ping/pong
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
  const results = []
  const check = (name, ok, extra) => {
    results.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : ''))
  }

  // mumu(id=7) 通过 WS 发送；xiaolin(id=2) 通过 WS 接收
  const mumuToken = await getToken('mumu', '123456')
  const xiaolinToken = await getToken('xiaolin', '123456')

  const receiver = new WebSocket('ws://127.0.0.1:3000/ws?token=' + xiaolinToken)
  let received = null
  receiver.on('message', d => {
    try {
      const msg = JSON.parse(d.toString())
      if (msg.type === 'message') received = msg
    } catch (e) {}
  })

  await new Promise((resolve, reject) => {
    receiver.on('open', resolve)
    receiver.on('error', reject)
    setTimeout(() => reject(new Error('receiver connect timeout')), 8000)
  })

  const sender = new WebSocket('ws://127.0.0.1:3000/ws?token=' + mumuToken)
  const events = []
  sender.on('message', d => {
    try { events.push(JSON.parse(d.toString())) } catch (e) {}
  })

  await new Promise((resolve, reject) => {
    sender.on('open', resolve)
    sender.on('error', reject)
    setTimeout(() => reject(new Error('sender connect timeout')), 8000)
  })

  // 1. ping/pong
  sender.send(JSON.stringify({ type: 'ping' }))
  await new Promise(r => setTimeout(r, 500))
  check('WS ping/pong', events.some(e => e.type === 'pong'))

  // 2. 发送消息（带 clientId 回执）
  const content = 'WS发送通道测试-' + Date.now()
  sender.send(JSON.stringify({ type: 'send', to: 2, content, goodsId: null, clientId: 'c-123' }))
  await new Promise(r => setTimeout(r, 1500))
  check('发送者收到 sent 回执', events.some(e => e.type === 'sent' && e.clientId === 'c-123' && e.data.content === content))

  // 3. 收件人实时收到
  check('收件人实时收到推送', !!received && received.data.content === content && received.data.from_id === 7)

  // 4. 消息已落库
  const convRes = await fetch(BASE + '/api/chat/messages/7', { headers: { Authorization: 'Bearer ' + xiaolinToken } })
  const conv = await convRes.json()
  check('消息已落库', conv.code === 0 && conv.data.list.some(m => m.content === content))

  // 5. 无 token 连接被拒绝
  const bad = new WebSocket('ws://127.0.0.1:3000/ws?token=invalid')
  let badRejected = false
  bad.on('error', () => { badRejected = true })
  bad.on('close', () => { badRejected = true })
  await new Promise(r => setTimeout(r, 1500))
  check('无效 token 拒绝连接', badRejected)

  // 6. 空内容消息被丢弃
  sender.send(JSON.stringify({ type: 'send', to: 2, content: '   ', clientId: 'c-empty' }))
  await new Promise(r => setTimeout(r, 800))
  const emptyEchoed = events.some(e => e.type === 'sent' && e.clientId === 'c-empty')
  check('空内容消息被丢弃', !emptyEchoed)

  sender.close()
  receiver.close()

  console.log(results.join('\n'))
  const fails = results.filter(r => r.startsWith('FAIL')).length
  console.log('\n' + (fails === 0 ? 'ALL PASS' : fails + ' FAILED'))
  process.exit(fails === 0 ? 0 : 1)
}

main().catch(e => { console.error('FATAL:', e); process.exit(2) })
