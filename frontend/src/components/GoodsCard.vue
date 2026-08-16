<template>
  <view class="card" @tap="goDetail">
    <view class="img-wrap">
      <image class="cover" :src="cover" mode="widthFix" lazy-load />
      <text v-if="item.mode === 'exchange'" class="badge-ex">置换</text>
      <text v-if="item.status === 'sold'" class="badge-sold">已售出</text>
    </view>
    <view class="body">
      <view class="title clamp2">{{ item.title }}</view>
      <view class="row">
        <view v-if="item.mode === 'exchange'" class="price-ex">置换</view>
        <view v-else class="price">
          <text class="unit">¥</text>
          <text class="num">{{ formatPrice(item.price) }}</text>
        </view>
        <text class="loc ellipsis">{{ item.location }}</text>
      </view>
      <view class="seller-row">
        <image class="avatar" :src="avatar" mode="aspectFill" />
        <text class="nick ellipsis">{{ sellerName }}</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import { imgUrl } from '@/utils/url'
import { formatPrice } from '@/utils/format'

const props = defineProps({
  item: { type: Object, required: true }
})

const cover = computed(() => imgUrl(props.item.images && props.item.images[0]))
const avatar = computed(() => imgUrl(props.item.seller && props.item.seller.avatar))
const sellerName = computed(() => (props.item.seller && props.item.seller.nickname) || '同学')

function goDetail() {
  uni.navigateTo({ url: '/pages/detail/detail?id=' + props.item.id })
}
</script>

<style>
.card {
  break-inside: avoid;
  margin-bottom: 16rpx;
  background: #ffffff;
  border-radius: 16rpx;
  overflow: hidden;
}
.img-wrap {
  position: relative;
  width: 100%;
}
.cover {
  width: 100%;
  height: auto;
  display: block;
  min-height: 120rpx;
  background: #f0f0f0;
}
.badge-ex {
  position: absolute;
  top: 12rpx;
  left: 12rpx;
  background: #ffc300;
  color: #6b4b00;
  font-size: 20rpx;
  font-weight: 600;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}
.badge-sold {
  position: absolute;
  top: 12rpx;
  right: 12rpx;
  background: rgba(0, 0, 0, 0.5);
  color: #ffffff;
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}
.body {
  padding: 14rpx 16rpx 16rpx;
}
.title {
  font-size: 26rpx;
  color: #333333;
  line-height: 1.4;
  word-break: break-all;
}
.row {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}
.price {
  display: flex;
  align-items: baseline;
  flex-shrink: 0;
}
.unit {
  font-size: 22rpx;
  color: #ff5000;
  font-weight: 600;
}
.num {
  font-size: 32rpx;
  color: #ff5000;
  font-weight: 700;
}
.price-ex {
  font-size: 22rpx;
  color: #a97500;
  background: #fff6d8;
  border: 1rpx solid #ffe58a;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  flex-shrink: 0;
}
.loc {
  flex: 1;
  margin-left: 12rpx;
  font-size: 20rpx;
  color: #b0b0b0;
  text-align: right;
}
.seller-row {
  display: flex;
  align-items: center;
  margin-top: 12rpx;
}
.avatar {
  width: 34rpx;
  height: 34rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #f0f0f0;
}
.nick {
  margin-left: 8rpx;
  font-size: 20rpx;
  color: #888888;
  flex: 1;
}
</style>
