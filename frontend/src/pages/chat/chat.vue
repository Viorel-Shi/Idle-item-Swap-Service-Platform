<template>
  <view class="page">
    <!-- 关联物品条 -->
    <view v-if="goodsInfo" class="goods-bar" @tap="goGoodsDetail">
      <image class="goods-thumb" :src="imgUrl(goodsInfo.images && goodsInfo.images[0])" mode="aspectFill" />
      <view class="goods-info">
        <text class="goods-title ellipsis">{{ goodsInfo.title }}</text>
        <text class="goods-price">
          {{ goodsInfo.mode === 'exchange' ? '置换' : '¥' + formatPrice(goodsInfo.price) }}
        </text>
      </view>
      <text class="goods-arrow">›</text>
    </view>

    <!-- 消息列表 -->
    <scroll-view
      class="msg-list"
      :class="{ 'with-bar': !!goodsInfo }"
      scroll-y
      :scroll-into-view="scrollInto"
      scroll-with-animation
    >
      <view v-for="m in messages" :key="m.id" :id="'msg-' + m.id" class="msg-item">
        <view class="time-divider">{{ fullTime(m.created_at) }}</view>
        <view class="bubble-row" :class="{ mine: m.from_id === myId }">
          <image class="bubble-avatar" :src="m.from_id === myId ? myAvatar : partnerAvatar" mode="aspectFill" />
          <view class="bubble-wrap">
            <view class="bubble" :class="{ mine: m.from_id === myId }">{{ m.content }}</view>
            <view v-if="m.goods_id" class="bubble-goods" @tap="goBubbleGoods(m.goods_id)">
              <text class="bubble-goods-link">📦 查看相关物品 ›</text>
            </view>
          </view>
        </view>
      </view>
      <view id="msg-bottom" class="bottom-anchor"></view>
    </scroll-view>

    <!-- 输入栏 -->
    <view class="input-bar">
      <input
        v-model="text"
        class="input"
        placeholder="输入消息..."
        confirm-type="send"
        :adjust-position="true"
        @confirm="send"
      />
      <view class="send-btn" :class="{ disabled: !text.trim() }" @tap="send">发送</view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad, onShow, onUnload } from '@dcloudio/uni-app'
import { auth } from '@/store/auth'
import { imgUrl } from '@/utils/url'
import { formatPrice, fullTime } from '@/utils/format'
import { getMessages, markRead, sendMessage } from '@/api/chat'
import { getGoodsDetail } from '@/api/goods'
import { onWS, offWS, sendWS, isConnected } from '@/utils/ws'

const partnerId = ref(0)
const goodsId = ref(0)
const partner = ref(null)
const goodsInfo = ref(null)
const messages = ref([])
const text = ref('')
const scrollInto = ref('')

const myId = computed(() => (auth.user ? auth.user.id : 0))
const myAvatar = computed(() => imgUrl(auth.user && auth.user.avatar))
const partnerAvatar = computed(() => imgUrl(partner.value && partner.value.avatar))

onLoad(opt => {
  partnerId.value = Number(opt.userId)
  goodsId.value = opt.goodsId ? Number(opt.goodsId) : 0
  uni.setNavigationBarTitle({ title: '私聊' })
})

onShow(async () => {
  // 先移除再注册，避免页面返回时重复订阅导致消息重复渲染
  offWS('message', onReceive)
  onWS('message', onReceive)
  await loadHistory()
  if (goodsId.value) loadGoodsInfo()
})

onUnload(() => {
  offWS('message', onReceive)
})

async function loadHistory() {
  try {
    const data = await getMessages(partnerId.value)
    partner.value = data.partner
    uni.setNavigationBarTitle({ title: data.partner.nickname })
    messages.value = data.list
    markRead(partnerId.value)
    scrollToBottom()
  } catch (e) {}
}

async function loadGoodsInfo() {
  try {
    goodsInfo.value = await getGoodsDetail(goodsId.value)
  } catch (e) {}
}

function onReceive(msg) {
  if (msg.from_id === partnerId.value) {
    messages.value.push(msg)
    scrollToBottom()
    markRead(partnerId.value)
  }
}

function scrollToBottom() {
  setTimeout(() => {
    scrollInto.value = ''
    setTimeout(() => {
      scrollInto.value = 'msg-bottom'
    }, 50)
  }, 50)
}

function appendMessage(msg) {
  // 去重：WS 回执迟到触发 HTTP 兜底后，避免同内容消息重复上屏
  const last = messages.value[messages.value.length - 1]
  if (last && last.from_id === myId.value && last.content === msg.content) {
    const dt = Math.abs(
      new Date(String(msg.created_at).replace(' ', 'T')).getTime() -
      new Date(String(last.created_at).replace(' ', 'T')).getTime()
    )
    if (dt < 5000) return
  }
  messages.value.push(msg)
}

// 优先走 WebSocket 即时通道（带回执确认），未连接或超时则 HTTP 兜底
async function send() {
  const content = text.value.trim()
  if (!content) return
  text.value = ''
  if (isConnected()) {
    const ok = await new Promise(resolve => {
      const clientId = 'c' + Date.now()
      const handler = data => {
        if (data.clientId !== clientId) return
        offWS('sent', handler)
        if (data.data && data.data.from_id === myId.value) appendMessage(data.data)
        resolve(true)
      }
      onWS('sent', handler)
      sendWS({ type: 'send', to: partnerId.value, content, goodsId: goodsId.value || null, clientId })
      setTimeout(() => {
        offWS('sent', handler)
        resolve(false)
      }, 3000)
    })
    if (ok) {
      scrollToBottom()
      return
    }
  }
  // HTTP 兜底
  try {
    const res = await sendMessage({ to: partnerId.value, content, goodsId: goodsId.value || null })
    appendMessage(res)
  } catch (e) {}
  scrollToBottom()
}

const goGoodsDetail = () => {
  if (goodsId.value) uni.navigateTo({ url: '/pages/detail/detail?id=' + goodsId.value })
}
const goBubbleGoods = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
</script>

<style>
.page {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f6f7f9;
}
.goods-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 16rpx 24rpx;
  border-bottom: 1rpx solid #f0f0f0;
  flex-shrink: 0;
}
.goods-thumb {
  width: 76rpx;
  height: 76rpx;
  border-radius: 10rpx;
  background: #f0f0f0;
}
.goods-info {
  flex: 1;
  margin-left: 16rpx;
  min-width: 0;
}
.goods-title {
  display: block;
  font-size: 24rpx;
  color: #333333;
}
.goods-price {
  display: block;
  margin-top: 4rpx;
  font-size: 22rpx;
  color: #ff5000;
}
.goods-arrow {
  color: #c0c0c0;
  font-size: 34rpx;
}
.msg-list {
  flex: 1;
  overflow: hidden;
  padding: 20rpx 24rpx;
  box-sizing: border-box;
}
.msg-list.with-bar {
  /* 有物品条时占位 */
}
.msg-item {
  margin-bottom: 24rpx;
}
.time-divider {
  text-align: center;
  font-size: 20rpx;
  color: #b0b0b0;
  margin-bottom: 20rpx;
}
.bubble-row {
  display: flex;
  align-items: flex-start;
}
.bubble-row.mine {
  flex-direction: row-reverse;
}
.bubble-avatar {
  width: 68rpx;
  height: 68rpx;
  border-radius: 50%;
  background: #f0f0f0;
  flex-shrink: 0;
}
.bubble-wrap {
  max-width: 68%;
  margin: 0 16rpx;
}
.bubble {
  background: #ffffff;
  border-radius: 16rpx;
  padding: 18rpx 22rpx;
  font-size: 28rpx;
  color: #333333;
  line-height: 1.5;
  word-break: break-all;
  border-top-left-radius: 4rpx;
}
.bubble.mine {
  background: #ffe97a;
  border-top-left-radius: 16rpx;
  border-top-right-radius: 4rpx;
}
.bubble-goods {
  margin-top: 8rpx;
  background: #ffffff;
  border-radius: 10rpx;
  padding: 10rpx 18rpx;
  display: inline-block;
}
.bubble-goods-link {
  font-size: 22rpx;
  color: #ff9800;
}
.bottom-anchor {
  height: 4rpx;
}
.input-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 14rpx 20rpx;
  padding-bottom: calc(14rpx + env(safe-area-inset-bottom));
  border-top: 1rpx solid #f0f0f0;
  flex-shrink: 0;
}
.input {
  flex: 1;
  background: #f2f3f5;
  border-radius: 36rpx;
  height: 68rpx;
  padding: 0 28rpx;
  font-size: 28rpx;
}
.send-btn {
  margin-left: 16rpx;
  background: #ffc300;
  color: #5c4300;
  font-size: 28rpx;
  font-weight: 600;
  border-radius: 36rpx;
  padding: 14rpx 36rpx;
}
.send-btn.disabled {
  opacity: 0.5;
}
</style>
