import { reactive } from 'vue'
import { connectWS, closeWS } from '@/utils/ws'

// 全局登录状态（响应式）
export const auth = reactive({
  token: uni.getStorageSync('token') || '',
  user: uni.getStorageSync('user') || null
})

export function setLogin(token, user) {
  auth.token = token
  auth.user = user
  uni.setStorageSync('token', token)
  uni.setStorageSync('user', user)
  // 先断开旧连接再重连，避免沿用上一个账号身份的 WS（换号登录场景）
  closeWS()
  connectWS()
}

export function setUser(user) {
  auth.user = user
  uni.setStorageSync('user', user)
}

export function logout() {
  auth.token = ''
  auth.user = null
  uni.removeStorageSync('token')
  uni.removeStorageSync('user')
  closeWS()
}

export function isLogin() {
  return !!auth.token
}

// 需要登录的跳转守卫：未登录则去登录页
export function requireLogin() {
  if (auth.token) return true
  uni.navigateTo({ url: '/pages/login/login' })
  return false
}
