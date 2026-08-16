<template>
  <view class="page">
    <!-- 用户信息卡 -->
    <view class="profile-card" @tap="onProfileTap">
      <template v-if="isLogin">
        <image class="avatar" :src="avatarUrl" mode="aspectFill" />
        <view class="info">
          <view class="nick">{{ user.nickname }}</view>
          <view class="college">{{ user.college || '在校学生' }} · {{ user.username }}</view>
          <view v-if="user.bio" class="bio ellipsis">{{ user.bio }}</view>
        </view>
        <text class="arrow">›</text>
      </template>
      <template v-else>
        <image class="avatar" :src="defaultAvatar" mode="aspectFill" />
        <view class="info">
          <view class="nick">点击登录</view>
          <view class="college">登录后发布闲置、收藏好物</view>
        </view>
        <text class="arrow">›</text>
      </template>
    </view>

    <!-- 统计 -->
    <view class="stats-card">
      <view class="stat" @tap="goStats('publish')">
        <text class="num">{{ stats.publish }}</text>
        <text class="label">我的发布</text>
      </view>
      <view class="stat" @tap="goStats('favorite')">
        <text class="num">{{ stats.favorite }}</text>
        <text class="label">我的收藏</text>
      </view>
      <view class="stat" @tap="goStats('bought')">
        <text class="num">{{ stats.bought }}</text>
        <text class="label">我买到的</text>
      </view>
      <view class="stat" @tap="goStats('sold')">
        <text class="num">{{ stats.sold }}</text>
        <text class="label">我卖出的</text>
      </view>
    </view>

    <!-- 菜单 -->
    <view class="menu-card">
      <view class="menu-item" @tap="goMenu('my-posts')">
        <text class="menu-icon">📦</text><text class="menu-text">我的发布</text><text class="arrow">›</text>
      </view>
      <view class="menu-item" @tap="goMenu('my-favorites')">
        <text class="menu-icon">⭐</text><text class="menu-text">我的收藏</text><text class="arrow">›</text>
      </view>
      <view class="menu-item" @tap="goMenu('my-bought')">
        <text class="menu-icon">🛒</text><text class="menu-text">我买到的</text><text class="arrow">›</text>
      </view>
      <view class="menu-item" @tap="goMenu('my-sold')">
        <text class="menu-icon">💰</text><text class="menu-text">我卖出的</text><text class="arrow">›</text>
      </view>
    </view>

    <view class="menu-card">
      <view class="menu-item" @tap="goMenu('profile-edit')">
        <text class="menu-icon">✏️</text><text class="menu-text">编辑资料</text><text class="arrow">›</text>
      </view>
      <view v-if="isAdmin" class="menu-item" @tap="goMenu('admin')">
        <text class="menu-icon">🛡️</text><text class="menu-text">管理后台</text><text class="arrow">›</text>
      </view>
      <view class="menu-item" @tap="showAbout">
        <text class="menu-icon">ℹ️</text><text class="menu-text">关于平台</text><text class="arrow">›</text>
      </view>
    </view>

    <view v-if="isLogin" class="logout-btn" @tap="doLogout">退出登录</view>

    <view class="footer">校园智能物联闲置置换服务平台 v1.0.0</view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import config from '@/config'
import { auth, logout } from '@/store/auth'
import { imgUrl } from '@/utils/url'
import { getUserStats } from '@/api/user'

const isLogin = computed(() => !!auth.token)
const user = computed(() => auth.user || {})
const isAdmin = computed(() => auth.user && auth.user.role === 'admin')
const avatarUrl = computed(() => imgUrl(auth.user && auth.user.avatar))
const defaultAvatar = config.ORIGIN + '/placeholders/avatar-default.png'
const stats = ref({ publish: 0, favorite: 0, bought: 0, sold: 0 })

onShow(() => {
  if (auth.token) loadStats()
  else stats.value = { publish: 0, favorite: 0, bought: 0, sold: 0 }
})

async function loadStats() {
  try {
    stats.value = await getUserStats()
  } catch (e) {}
}

function onProfileTap() {
  if (!auth.token) uni.navigateTo({ url: '/pages/login/login' })
  else uni.navigateTo({ url: '/pages/profile-edit/profile-edit' })
}

function goStats(type) {
  if (!auth.token) return uni.navigateTo({ url: '/pages/login/login' })
  const map = { publish: 'my-posts', favorite: 'my-favorites', bought: 'my-bought', sold: 'my-sold' }
  uni.navigateTo({ url: '/pages/' + map[type] + '/' + map[type] })
}

function goMenu(name) {
  if (!auth.token) return uni.navigateTo({ url: '/pages/login/login' })
  uni.navigateTo({ url: '/pages/' + name + '/' + name })
}

function showAbout() {
  uni.showModal({
    title: '关于平台',
    content: '校园智能物联闲置置换服务平台：面向大学生的闲置二手出售 + 以物换物平台。支持 H5 网页、Windows 桌面、安卓 APP。',
    showCancel: false,
    confirmText: '知道了'
  })
}

function doLogout() {
  uni.showModal({
    title: '提示',
    content: '确定退出登录吗？',
    success: res => {
      if (res.confirm) {
        logout()
        uni.removeTabBarBadge({ index: 2 })
        uni.showToast({ title: '已退出', icon: 'none' })
      }
    }
  })
}
</script>

<style>
.page {
  min-height: 100vh;
  padding-bottom: 40rpx;
}
.profile-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #fff8dd, #ffffff 65%);
  padding: 60rpx 32rpx 40rpx;
}
.avatar {
  width: 128rpx;
  height: 128rpx;
  border-radius: 50%;
  background: #ffffff;
  border: 4rpx solid #ffffff;
  box-shadow: 0 4rpx 16rpx rgba(0, 0, 0, 0.08);
  flex-shrink: 0;
}
.info {
  flex: 1;
  margin-left: 24rpx;
  min-width: 0;
}
.nick {
  font-size: 36rpx;
  font-weight: 700;
  color: #333333;
}
.college {
  margin-top: 10rpx;
  font-size: 24rpx;
  color: #888888;
}
.bio {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #b0b0b0;
}
.arrow {
  color: #c0c0c0;
  font-size: 40rpx;
  margin-left: 12rpx;
}
.stats-card {
  display: flex;
  background: #ffffff;
  border-radius: 16rpx;
  margin: -20rpx 20rpx 0;
  padding: 28rpx 0;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.03);
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.stat + .stat {
  border-left: 1rpx solid #f5f5f5;
}
.num {
  font-size: 36rpx;
  font-weight: 700;
  color: #333333;
}
.label {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #888888;
}
.menu-card {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 20rpx 20rpx 0;
  padding: 8rpx 24rpx;
}
.menu-item {
  display: flex;
  align-items: center;
  height: 100rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.menu-item:last-child {
  border-bottom: none;
}
.menu-icon {
  font-size: 32rpx;
  margin-right: 20rpx;
}
.menu-text {
  flex: 1;
  font-size: 28rpx;
  color: #333333;
}
.menu-item .arrow {
  font-size: 34rpx;
}
.logout-btn {
  margin: 40rpx 20rpx 0;
  background: #ffffff;
  color: #fa5151;
  font-size: 30rpx;
  text-align: center;
  border-radius: 44rpx;
  height: 88rpx;
  line-height: 88rpx;
}
.footer {
  margin-top: 60rpx;
  text-align: center;
  font-size: 22rpx;
  color: #c0c0c0;
}
</style>
