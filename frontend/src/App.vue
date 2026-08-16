<script>
import { onLaunch } from '@dcloudio/uni-app'
import { auth } from '@/store/auth'
import { connectWS } from '@/utils/ws'

export default {
  onLaunch() {
    // 已登录则自动建立 WebSocket 连接（即时私信）
    if (auth.token) connectWS()
  }
}
</script>

<style>
page {
  background-color: #f6f7f9;
  color: #333333;
  font-size: 28rpx;
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
}

/* H5 桌面端：内容居中为手机版式（平板/电脑浏览器访问） */
/* #ifdef H5 */
@media (min-width: 768px) {
  uni-page-body {
    max-width: 820px;
    margin: 0 auto;
    min-height: 100vh;
    box-shadow: 0 0 30px rgba(0, 0, 0, 0.08);
  }
  uni-tabbar {
    max-width: 820px;
    margin: 0 auto;
  }
}
/* #endif */

/* 通用工具类 */
.ellipsis {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.clamp2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
</style>
