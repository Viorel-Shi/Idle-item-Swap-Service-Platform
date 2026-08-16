<template>
  <view class="page">
    <!-- 头像 -->
    <view class="card avatar-card" @tap="changeAvatar">
      <text class="label">头像</text>
      <view class="avatar-box">
        <image class="avatar" :src="avatarUrl" mode="aspectFill" />
        <text class="edit-tip">点击更换</text>
      </view>
    </view>

    <!-- 基本资料 -->
    <view class="card">
      <view class="field">
        <text class="label">昵称</text>
        <input v-model="form.nickname" class="input" placeholder="你的昵称" maxlength="20" />
      </view>
      <view class="field">
        <text class="label">学院</text>
        <input v-model="form.college" class="input" placeholder="所在学院" maxlength="30" />
      </view>
      <view class="field">
        <text class="label">性别</text>
        <picker :range="genders" class="picker" @change="form.gender = genders[Number($event.detail.value)]">
          <view class="picker-value">
            <text>{{ form.gender }}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
      <view class="field column">
        <text class="label">个人简介</text>
        <textarea v-model="form.bio" class="textarea" placeholder="介绍一下自己吧（120字以内）" maxlength="120" />
      </view>
      <view class="save-btn" @tap="save">保存资料</view>
    </view>

    <!-- 修改密码 -->
    <view class="card">
      <view class="section-title">修改密码</view>
      <view class="field">
        <text class="label">原密码</text>
        <input v-model="pwd.old" class="input" password placeholder="请输入原密码" />
      </view>
      <view class="field">
        <text class="label">新密码</text>
        <input v-model="pwd.next" class="input" password placeholder="6-32位新密码" />
      </view>
      <view class="field">
        <text class="label">确认新密码</text>
        <input v-model="pwd.confirm" class="input" password placeholder="再次输入新密码" />
      </view>
      <view class="save-btn light" @tap="savePassword">修改密码</view>
    </view>
  </view>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { auth, setUser } from '@/store/auth'
import { imgUrl } from '@/utils/url'
import { genders } from '@/utils/constants'
import { updateProfile, updatePassword } from '@/api/user'
import { uploadImage } from '@/api/request'

const form = reactive({ nickname: '', college: '', gender: '保密', bio: '' })
const pwd = reactive({ old: '', next: '', confirm: '' })

const avatarUrl = computed(() => imgUrl(auth.user && auth.user.avatar))

onShow(() => {
  if (auth.user) {
    form.nickname = auth.user.nickname
    form.college = auth.user.college
    form.gender = auth.user.gender || '保密'
    form.bio = auth.user.bio || ''
  }
})

async function changeAvatar() {
  const res = await uni.chooseImage({ count: 1, sizeType: ['compressed'] })
  if (!res.tempFilePaths || !res.tempFilePaths.length) return
  uni.showLoading({ title: '上传中...', mask: true })
  try {
    const url = await uploadImage(res.tempFilePaths[0])
    const user = await updateProfile({ avatar: url })
    setUser(user)
    uni.showToast({ title: '头像已更新', icon: 'success' })
  } catch (e) {}
  uni.hideLoading()
}

async function save() {
  if (!form.nickname.trim()) return uni.showToast({ title: '昵称不能为空', icon: 'none' })
  const user = await updateProfile({
    nickname: form.nickname.trim(),
    college: form.college.trim(),
    gender: form.gender,
    bio: form.bio.trim()
  })
  setUser(user)
  uni.showToast({ title: '已保存', icon: 'success' })
}

async function savePassword() {
  if (!pwd.old) return uni.showToast({ title: '请输入原密码', icon: 'none' })
  if (pwd.next.length < 6) return uni.showToast({ title: '新密码至少6位', icon: 'none' })
  if (pwd.next !== pwd.confirm) return uni.showToast({ title: '两次新密码不一致', icon: 'none' })
  await updatePassword({ oldPassword: pwd.old, newPassword: pwd.next })
  pwd.old = ''
  pwd.next = ''
  pwd.confirm = ''
  uni.showToast({ title: '密码已修改', icon: 'success' })
}
</script>

<style>
.page {
  min-height: 100vh;
  padding: 20rpx 0 60rpx;
}
.card {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 0 20rpx 20rpx;
  padding: 24rpx;
}
.avatar-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.label {
  font-size: 28rpx;
  color: #333333;
}
.avatar-box {
  display: flex;
  align-items: center;
}
.avatar {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: #f0f0f0;
}
.edit-tip {
  margin-left: 16rpx;
  font-size: 22rpx;
  color: #b0b0b0;
}
.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
  padding-bottom: 8rpx;
}
.field {
  display: flex;
  align-items: center;
  padding: 22rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.field:last-child {
  border-bottom: none;
}
.field .label {
  width: 160rpx;
  flex-shrink: 0;
}
.field.column {
  flex-direction: column;
  align-items: flex-start;
}
.field.column .label {
  width: auto;
  margin-bottom: 12rpx;
}
.input {
  flex: 1;
  font-size: 28rpx;
  text-align: right;
}
.picker {
  flex: 1;
}
.picker-value {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: 28rpx;
}
.arrow {
  margin-left: 8rpx;
  color: #c0c0c0;
  font-size: 30rpx;
}
.textarea {
  width: 100%;
  height: 140rpx;
  font-size: 26rpx;
  box-sizing: border-box;
}
.save-btn {
  margin-top: 30rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 30rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 44rpx;
  height: 84rpx;
  line-height: 84rpx;
}
.save-btn.light {
  background: #ffffff;
  border: 2rpx solid #ffc300;
  color: #a97500;
  line-height: 80rpx;
}
</style>
