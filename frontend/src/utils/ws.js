import config from '@/config'
import { auth } from '@/store/auth'

// WebSocket 单例：全局一条连接，按消息类型分发
let socket = null
let connected = false
let queue = []
let reconnectTimer = null
const listeners = {}

export function connectWS() {
  if (socket || !auth.token) return
  socket = uni.connectSocket({
    url: config.WS_URL + '?token=' + auth.token,
    complete: () => {}
  })
  socket.onOpen(() => {
    connected = true
    while (queue.length) {
      const item = queue.shift()
      doSend(item)
    }
  })
  socket.onMessage(res => {
    let msg = null
    try { msg = JSON.parse(res.data) } catch (e) { return }
    if (msg.type === 'sent') {
      // sent 回执需携带 clientId，供发送方匹配确认
      emit(msg.type, { clientId: msg.clientId, data: msg.data })
    } else {
      emit(msg.type, msg.data)
    }
  })
  socket.onClose(() => {
    connected = false
    socket = null
    if (auth.token) reconnectTimer = setTimeout(connectWS, 4000)
  })
  socket.onError(() => {
    try { socket.close() } catch (e) {}
  })
}

function doSend(obj) {
  socket.send({
    data: JSON.stringify(obj),
    fail: () => {}
  })
}

export function sendWS(obj) {
  if (connected && socket) doSend(obj)
  else queue.push(obj)
}

// 当前 WebSocket 是否处于连接状态（发送前判断，避免消息进入队列造成延迟/重复）
export function isConnected() {
  return connected && !!socket
}

export function onWS(type, fn) {
  if (!listeners[type]) listeners[type] = []
  listeners[type].push(fn)
}

export function offWS(type, fn) {
  const arr = listeners[type]
  if (!arr) return
  const i = arr.indexOf(fn)
  if (i > -1) arr.splice(i, 1)
}

function emit(type, data) {
  const arr = listeners[type] || []
  arr.forEach(fn => {
    try { fn(data) } catch (e) {}
  })
}

export function closeWS() {
  if (reconnectTimer) clearTimeout(reconnectTimer)
  reconnectTimer = null
  if (socket) {
    try { socket.close() } catch (e) {}
  }
  socket = null
  connected = false
  queue = []
}
