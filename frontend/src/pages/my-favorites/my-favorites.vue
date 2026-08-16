<template>
  <view class="page">
    <view v-if="list.length > 0" class="list">
      <view v-for="item in list" :key="item.id" class="item" @tap="goDetail(item.id)">
        <image class="thumb" :src="imgUrl(item.images && item.images[0])" mode="aspectFill" />
        <view class="info">
          <view class="title clamp2">{{ item.title }}</view>
          <view class="meta">
            <text v-if="item.mode === 'exchange'" class="ex-tag">置换</text>
            <text v-else class="price">¥{{ formatPrice(item.price) }}</text>
            <text class="loc">{{ item.location }}</text>
          </view>
          <view class="bottom">
            <text class="seller">{{ item.seller && item.seller.nickname }}</text>
            <text class="unfav" @tap.stop="unfavorite(item.id)">取消收藏</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">
      <text class="empty-icon">⭐</text>
      <text class="empty-text">还没有收藏的物品</text>
      <text class="empty-sub">遇到心动好物先收藏起来</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice } from '@/utils/format'
import { getMyFavorites, toggleFavorite } from '@/api/goods'

const list = ref([])
const loading = ref(true)

onShow(load)

async function load() {
  try {
    list.value = await getMyFavorites()
  } catch (e) {}
  loading.value = false
}

const goDetail = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })

async function unfavorite(id) {
  await toggleFavorite(id)
  uni.showToast({ title: '已取消收藏', icon: 'none' })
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
.title {
  font-size: 28rpx;
  color: #333333;
  line-height: 1.4;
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
.loc {
  margin-left: 16rpx;
  font-size: 22rpx;
  color: #b0b0b0;
}
.bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}
.seller {
  font-size: 22rpx;
  color: #888888;
}
.unfav {
  font-size: 22rpx;
  color: #999999;
  border: 2rpx solid #e0e0e0;
  border-radius: 26rpx;
  padding: 6rpx 20rpx;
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
.empty-sub {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #b0b0b0;
}
</style>
