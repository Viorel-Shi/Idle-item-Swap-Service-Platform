// ═══════════════════════════════════════════════════════════════
// 全局配置：后端服务器地址
//  - H5 / Electron：由后端同源托管，使用相对路径即可，无需修改
//  - 安卓 APP：请把下面的 IP 改为你电脑的局域网 IP（手机与电脑连同一 WiFi）
//═══════════════════════════════════════════════════════════════

let BASE_URL = '/api'   // 接口前缀
let ORIGIN = ''         // 图片等静态资源前缀
let WS_URL = ''         // WebSocket 地址

// #ifdef H5
WS_URL = (window.location.protocol === 'https:' ? 'wss://' : 'ws://') + window.location.host + '/ws'
// #endif

// #ifdef APP-PLUS
BASE_URL = 'http://192.168.1.100:3000/api'   // ← 改成后端电脑的局域网 IP
ORIGIN = 'http://192.168.1.100:3000'
WS_URL = 'ws://192.168.1.100:3000/ws'
// #endif

export default {
  BASE_URL,
  ORIGIN,
  WS_URL,
  // 学校名称（首页顶部展示，可按学校修改）
  CAMPUS_NAME: '阳光大学'
}
