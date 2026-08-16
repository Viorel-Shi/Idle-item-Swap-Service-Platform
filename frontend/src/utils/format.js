// 格式化工具
export function formatPrice(p) {
  const n = Number(p)
  if (isNaN(n)) return '0'
  return n.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
}

export function timeAgo(str) {
  if (!str) return ''
  const t = new Date(String(str).replace(' ', 'T')).getTime()
  if (isNaN(t)) return str
  const diff = Date.now() - t
  const min = 60 * 1000
  const hour = 60 * min
  const day = 24 * hour
  if (diff < min) return '刚刚'
  if (diff < hour) return Math.floor(diff / min) + '分钟前'
  if (diff < day) return Math.floor(diff / hour) + '小时前'
  if (diff < 30 * day) return Math.floor(diff / day) + '天前'
  return String(str).slice(0, 10)
}

export function fullTime(str) {
  if (!str) return ''
  return String(str).slice(0, 16)
}
