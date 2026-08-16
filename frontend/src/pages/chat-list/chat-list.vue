<template>
  <view class="page">
    <view v-if="!isLogin" class="empty">
      <text class="empty-icon">💬</text>
      <text class="empty-text">登录后和同学聊起来</text>
      <view class="login-btn" @tap="goLogin">去登录</view>
    </view>

    <template v-else>
      <view v-if="list.length > 0" class="conv-list">
        <view v-for="c in list" :key="c.other.id" class="conv-item" @tap="goChat(c)">
          <view class="avatar-wrap">
            <image class="avatar" :src="imgUrl(c.other.avatar)" mode="aspectFill" />
            <view v-if="c.unread > 0" class="badge">{{ c.unread > 99 ? '99+' : c.unread }}</view>
          </view>
          <view class="info">
            <view class="top">
              <text class="nick">{{ c.other.nickname }}</text>
              <text class="time">{{ timeAgo(c.lastMessage.created_at) }}</text>
            </view>
            <view class="bottom">
              <text class="preview ellipsis">
                <text v-if="c.lastMessage.goods_title" class="goods-link">[{{ c.lastMessage.goods_title }}] </text>
                {{ c.lastMessage.content }}
              </text>
            </view>
          </view>
        </view>
      </view>
      <view v-else class="empty">
        <text class="empty-icon">🍃</text>
        <text class="empty-text">还没有消息</text>
        <text class="empty-sub">看到心仪的闲置就去私聊吧</text>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow, onUnload } from '@dcloudio/uni-app'
import { auth } from '@/store/auth'
import { imgUrl } from '@/utils/url'
import { timeAgo } from '@/utils/format'
import { getConversations } from '@/api/chat'
import { onWS, offWS } from '@/utils/ws'

const isLogin = computed(() => !!auth.token)
const list = ref([])

async function refresh() {
  if (!auth.token) return
  try {
    const data = await getConversations()
    list.value = data
    updateBadge()
  } catch (e) {}
}

function updateBadge() {
  let total = 0
  list.value.forEach(c => { total += c.unread || 0 })
  if (total > 0) {
    uni.setTabBarBadge({ index: 2, text: total > 99 ? '99+' : String(total) })
  } else {
    uni.removeTabBarBadge({ index: 2 })
  }
}

function onNewMessage() {
  refresh()
}

const goChat = c => {
  uni.navigateTo({ url: '/pages/chat/chat?userId=' + c.other.id })
}

const goLogin = () => uni.navigateTo({ url: '/pages/login/login' })

onShow(() => {
  offWS('message', onNewMessage)
  offWS('sent', onNewMessage)
  onWS('message', onNewMessage)
  onWS('sent', onNewMessage)
  refresh()
})
onUnload(() => {
  offWS('message', onNewMessage)
  offWS('sent', onNewMessage)
})
</script>

<style>
.page {
  min-height: 100vh;
}
.conv-list {
  padding: 0 24rpx;
}
.conv-item {
  display: flex;
  align-items: center;
  padding: 26rpx 8rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.avatar {
  width: 96rpx;
  height: 96rpx;
  border-radius: 50%;
  background: #f0f0f0;
}
.badge {
  position: absolute;
  top: -8rpx;
  right: -8rpx;
  min-width: 34rpx;
  height: 34rpx;
  padding: 0 8rpx;
  background: #fa5151;
  color: #ffffff;
  font-size: 20rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}
.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nick {
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
}
.time {
  font-size: 22rpx;
  color: #b0b0b0;
}
.bottom {
  margin-top: 10rpx;
}
.preview {
  font-size: 24rpx;
  color: #999999;
}
.goods-link {
  color: #ff9800;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 180rpx 0;
}
.empty-icon {
  font-size: 96rpx;
}
.empty-text {
  margin-top: 24rpx;
  font-size: 28rpx;
  color: #888888;
}
.empty-sub {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #b0b0b0;
}
.login-btn {
  margin-top: 40rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 28rpx;
  font-weight: 700;
  border-radius: 40rpx;
  padding: 16rpx 80rpx;
}
</style>
