import config from '@/config'
import { auth } from '@/store/auth'
import { closeWS } from '@/utils/ws'

let loginRedirecting = false

// 统一请求封装：{ code:0, msg, data }
// options: { url, method, data, auth: true|false, silent }
export default function request(options) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' }
    if (options.auth !== false && auth.token) {
      header.Authorization = 'Bearer ' + auth.token
    }
    uni.request({
      url: config.BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header,
      success: res => {
        const body = res.data || {}
        if (res.statusCode === 401) {
          handleUnauthorized()
          reject(body)
        } else if (body.code === 0) {
          resolve(body.data)
        } else {
          if (!options.silent) uni.showToast({ title: body.msg || '操作失败', icon: 'none' })
          reject(body)
        }
      },
      fail: err => {
        if (!options.silent) uni.showToast({ title: '网络异常，请检查服务是否启动', icon: 'none' })
        reject(err)
      }
    })
  })
}

function handleUnauthorized() {
  auth.token = ''
  auth.user = null
  uni.removeStorageSync('token')
  uni.removeStorageSync('user')
  closeWS()
  if (!loginRedirecting) {
    loginRedirecting = true
    uni.navigateTo({
      url: '/pages/login/login',
      complete: () => { loginRedirecting = false }
    })
  }
}

// 图片上传
export function uploadImage(filePath) {
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: config.BASE_URL + '/upload',
      filePath,
      name: 'file',
      header: auth.token ? { Authorization: 'Bearer ' + auth.token } : {},
      success: res => {
        let body = {}
        try { body = JSON.parse(res.data) } catch (e) {}
        if (body.code === 0) resolve(body.data.url)
        else {
          uni.showToast({ title: body.msg || '上传失败', icon: 'none' })
          reject(body)
        }
      },
      fail: () => {
        uni.showToast({ title: '上传失败，请重试', icon: 'none' })
        reject(new Error('upload fail'))
      }
    })
  })
}
