<template>
  <view class="page">
    <view v-if="list.length > 0" class="list">
      <view v-for="item in list" :key="item.id" class="item" @tap="goDetail(item.id)">
        <image class="thumb" :src="imgUrl(item.images && item.images[0])" mode="aspectFill" />
        <view class="info">
          <view class="top">
            <text class="title ellipsis">{{ item.title }}</text>
            <text class="status" :class="item.status">{{ statusText(item.status) }}</text>
          </view>
          <view class="meta">
            <text v-if="item.mode === 'exchange'" class="ex-tag">置换</text>
            <text v-else class="price">¥{{ formatPrice(item.price) }}</text>
            <text class="time">{{ timeAgo(item.created_at) }}</text>
          </view>
          <view v-if="item.status === 'off' && item.off_reason" class="reason">下架原因：{{ item.off_reason }}</view>
          <view class="actions">
            <text class="btn" @tap.stop="editItem(item.id)">编辑</text>
            <text v-if="item.status === 'on'" class="btn" @tap.stop="changeStatus(item, 'off')">下架</text>
            <text v-else-if="item.status !== 'sold'" class="btn" @tap.stop="changeStatus(item, 'on')">上架</text>
            <text v-if="item.status === 'sold'" class="btn" @tap.stop="changeStatus(item, 'on')">重新上架</text>
            <text class="btn danger" @tap.stop="removeItem(item.id)">删除</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">
      <text class="empty-icon">📦</text>
      <text class="empty-text">还没有发布过闲置</text>
      <view class="publish-btn" @tap="goPublish">去发布</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice, timeAgo } from '@/utils/format'
import { goodsStatusMap } from '@/utils/constants'
import { getMyGoods, setGoodsStatus, deleteGoods } from '@/api/goods'

const list = ref([])
const loading = ref(true)
const statusText = s => goodsStatusMap[s] || s

onShow(load)

async function load() {
  try {
    list.value = await getMyGoods()
  } catch (e) {}
  loading.value = false
}

const goDetail = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
const editItem = id => uni.navigateTo({ url: '/pages/publish/publish?id=' + id })
const goPublish = () => uni.switchTab({ url: '/pages/publish/publish' })

async function changeStatus(item, status) {
  let reason = ''
  if (status === 'off') {
    const res = await uni.showModal({ title: '下架物品', editable: true, placeholderText: '下架原因（选填）' })
    if (!res.confirm) return
    reason = (res.content || '').trim()
  }
  await setGoodsStatus(item.id, status, reason)
  uni.showToast({ title: status === 'on' ? '已上架' : '已下架', icon: 'none' })
  load()
}

async function removeItem(id) {
  const res = await uni.showModal({ title: '提示', content: '确定删除这件物品吗？', confirmColor: '#fa5151' })
  if (!res.confirm) return
  await deleteGoods(id)
  uni.showToast({ title: '已删除', icon: 'none' })
  load()
}
</script>

<style>
.page {
  min-height: 100vh;
}
.list {
  padding: 20rpx 24rpx;
}
.item {
  display: flex;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}
.thumb {
  width: 160rpx;
  height: 160rpx;
  border-radius: 12rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.top {
  display: flex;
  align-items: center;
}
.title {
  flex: 1;
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.status {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
  margin-left: 12rpx;
}
.status.on {
  background: #e8f7ec;
  color: #2e9e5b;
}
.status.off {
  background: #f5f5f5;
  color: #999999;
}
.status.sold {
  background: #ffecec;
  color: #fa5151;
}
.meta {
  display: flex;
  align-items: center;
  margin-top: 14rpx;
}
.price {
  font-size: 30rpx;
  font-weight: 700;
  color: #ff5000;
}
.ex-tag {
  font-size: 22rpx;
  color: #a97500;
  background: #fff6d8;
  border: 1rpx solid #ffe58a;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
}
.time {
  margin-left: auto;
  font-size: 22rpx;
  color: #b0b0b0;
}
.reason {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #fa5151;
}
.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: auto;
  padding-top: 14rpx;
}
.btn {
  font-size: 24rpx;
  color: #555555;
  border: 2rpx solid #e0e0e0;
  border-radius: 28rpx;
  padding: 8rpx 24rpx;
  margin-left: 16rpx;
}
.btn.danger {
  color: #fa5151;
  border-color: #ffb3b3;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 160rpx 0;
}
.empty-icon {
  font-size: 96rpx;
}
.empty-text {
  margin-top: 24rpx;
  font-size: 28rpx;
  color: #888888;
}
.publish-btn {
  margin-top: 40rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 28rpx;
  font-weight: 700;
  border-radius: 40rpx;
  padding: 16rpx 80rpx;
}
</style>
