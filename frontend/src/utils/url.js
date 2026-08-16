import config from '@/config'

// 相对路径 -> 完整图片地址（H5 相对同源，APP 用绝对地址）
export function imgUrl(path) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  if (path.charAt(0) === '/') return config.ORIGIN + path
  return config.ORIGIN + '/' + path
}
