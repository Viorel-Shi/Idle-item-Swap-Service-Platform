<template>
  <view class="page">
    <view class="head">
      <view class="title">注册校园账号</view>
      <view class="sub">仅限本校学生使用</view>
    </view>

    <view class="card">
      <view class="input-row">
        <text class="icon">🎓</text>
        <input v-model="form.username" class="input" placeholder="学号（3-20位字母数字）" maxlength="20" />
      </view>
      <view class="input-row">
        <text class="icon">😊</text>
        <input v-model="form.nickname" class="input" placeholder="昵称（20字以内）" maxlength="20" />
      </view>
      <view class="input-row">
        <text class="icon">🏛</text>
        <input v-model="form.college" class="input" placeholder="学院（选填）" maxlength="30" />
      </view>
      <view class="input-row">
        <text class="icon">👤</text>
        <picker :range="genders" class="picker" @change="form.gender = genders[Number($event.detail.value)]">
          <view class="picker-value">
            <text :class="{ placeholder: form.gender === '保密' }">{{ form.gender }}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
      <view class="input-row">
        <text class="icon">🔒</text>
        <input v-model="form.password" class="input" password placeholder="密码（6-32位）" maxlength="32" />
      </view>
      <view class="input-row">
        <text class="icon">✅</text>
        <input v-model="form.password2" class="input" password placeholder="确认密码" maxlength="32" @confirm="doRegister" />
      </view>

      <view class="register-btn" :class="{ disabled: submitting }" @tap="doRegister">
        {{ submitting ? '注册中...' : '注 册' }}
      </view>
      <view class="links">
        <text @tap="goLogin">已有账号？去登录</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { register } from '@/api/auth'
import { setLogin } from '@/store/auth'
import { genders } from '@/utils/constants'

const form = reactive({ username: '', nickname: '', college: '', gender: '保密', password: '', password2: '' })
const submitting = ref(false)

async function doRegister() {
  if (submitting.value) return
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(form.username.trim())) {
    return uni.showToast({ title: '学号需为3-20位字母数字', icon: 'none' })
  }
  if (!form.nickname.trim()) return uni.showToast({ title: '请填写昵称', icon: 'none' })
  if (form.password.length < 6) return uni.showToast({ title: '密码至少6位', icon: 'none' })
  if (form.password !== form.password2) return uni.showToast({ title: '两次密码不一致', icon: 'none' })

  submitting.value = true
  try {
    const data = await register({
      username: form.username.trim(),
      nickname: form.nickname.trim(),
      college: form.college.trim(),
      gender: form.gender,
      password: form.password
    })
    setLogin(data.token, data.user)
    uni.showToast({ title: '注册成功', icon: 'success' })
    setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 600)
  } catch (e) {}
  submitting.value = false
}

const goLogin = () => uni.navigateBack()
</script>

<style>
.page {
  min-height: 100vh;
  background: #f6f7f9;
  padding: 0 48rpx;
}
.head {
  padding: 60rpx 0 40rpx;
}
.title {
  font-size: 44rpx;
  font-weight: 700;
  color: #333333;
}
.sub {
  margin-top: 12rpx;
  font-size: 26rpx;
  color: #999999;
}
.card {
  background: #ffffff;
  border-radius: 20rpx;
  padding: 20rpx 36rpx 40rpx;
}
.input-row {
  display: flex;
  align-items: center;
  border-bottom: 1rpx solid #f5f5f5;
  height: 100rpx;
}
.icon {
  font-size: 30rpx;
  margin-right: 16rpx;
}
.input {
  flex: 1;
  font-size: 28rpx;
}
.picker {
  flex: 1;
}
.picker-value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 28rpx;
  color: #333333;
}
.picker-value .placeholder {
  color: #b0b0b0;
}
.arrow {
  color: #c0c0c0;
  font-size: 30rpx;
}
.register-btn {
  margin-top: 40rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 32rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 44rpx;
  height: 88rpx;
  line-height: 88rpx;
}
.register-btn.disabled {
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
</style>
