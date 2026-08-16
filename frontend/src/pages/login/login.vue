<template>
  <view class="page">
    <view class="brand">
      <image class="logo" :src="logoUrl" mode="aspectFit" />
      <view class="name">校园智能物联闲置置换平台</view>
      <view class="slogan">闲置不浪费 · 交换更青春</view>
    </view>

    <view class="card">
      <view class="input-row">
        <text class="icon">🎓</text>
        <input v-model="username" class="input" placeholder="学号 / 用户名" />
      </view>
      <view class="input-row">
        <text class="icon">🔒</text>
        <input v-model="password" class="input" password placeholder="密码" @confirm="doLogin" />
      </view>
      <view class="login-btn" :class="{ disabled: submitting }" @tap="doLogin">
        {{ submitting ? '登录中...' : '登 录' }}
      </view>
      <view class="links">
        <text @tap="goRegister">没有账号？立即注册</text>
      </view>
    </view>

    <view class="demo-tip" @tap="fillAdmin">
      <text>演示账号：admin / admin123（管理员）· 点击填入</text>
    </view>
    <view class="demo-tip" @tap="fillStudent">
      <text>演示账号：xiaolin / 123456（学生）· 点击填入</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import config from '@/config'
import { login } from '@/api/auth'
import { setLogin } from '@/store/auth'

const logoUrl = config.ORIGIN + '/placeholders/logo.png'
const username = ref('')
const password = ref('')
const submitting = ref(false)

async function doLogin() {
  if (submitting.value) return
  if (!username.value.trim()) return uni.showToast({ title: '请输入用户名', icon: 'none' })
  if (!password.value) return uni.showToast({ title: '请输入密码', icon: 'none' })

  submitting.value = true
  try {
    const data = await login({ username: username.value.trim(), password: password.value })
    setLogin(data.token, data.user)
    uni.showToast({ title: '登录成功', icon: 'success' })
    setTimeout(() => {
      const pages = getCurrentPages()
      if (pages.length > 1) uni.navigateBack()
      else uni.switchTab({ url: '/pages/index/index' })
    }, 600)
  } catch (e) {}
  submitting.value = false
}

const goRegister = () => uni.navigateTo({ url: '/pages/register/register' })
const fillAdmin = () => { username.value = 'admin'; password.value = 'admin123' }
const fillStudent = () => { username.value = 'xiaolin'; password.value = '123456' }
</script>

<style>
.page {
  min-height: 100vh;
  background: linear-gradient(180deg, #fff8dd 0%, #f6f7f9 36%);
  padding: 0 48rpx;
}
.brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 140rpx 0 60rpx;
}
.logo {
  width: 160rpx;
  height: 160rpx;
  border-radius: 36rpx;
}
.name {
  margin-top: 28rpx;
  font-size: 36rpx;
  font-weight: 700;
  color: #333333;
}
.slogan {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #999999;
}
.card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 40rpx 36rpx;
  box-shadow: 0 8rpx 30rpx rgba(0, 0, 0, 0.04);
}
.input-row {
  display: flex;
  align-items: center;
  background: #f6f7f9;
  border-radius: 14rpx;
  padding: 0 24rpx;
  height: 92rpx;
  margin-bottom: 24rpx;
}
.icon {
  font-size: 32rpx;
  margin-right: 16rpx;
}
.input {
  flex: 1;
  font-size: 28rpx;
}
.login-btn {
  margin-top: 12rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 32rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 44rpx;
  height: 88rpx;
  line-height: 88rpx;
}
.login-btn.disabled {
  opacity: 0.6;
}
.links {
  margin-top: 28rpx;
  text-align: center;
  font-size: 26rpx;
  color: #888888;
}
.links text {
  color: #ff9800;
}
.demo-tip {
  margin-top: 24rpx;
  text-align: center;
  background: #ffffff;
  border-radius: 14rpx;
  padding: 20rpx;
  font-size: 22rpx;
  color: #999999;
}
</style>
