<template>
  <view class="page">
    <view v-if="list.length > 0" class="list">
      <view v-for="o in list" :key="o.id" class="item">
        <view class="head" @tap="goDetail(o.goods_id)">
          <image class="thumb" :src="imgUrl(o.goods.images && o.goods.images[0])" mode="aspectFill" />
          <view class="info">
            <view class="title ellipsis">{{ o.goods.title }}</view>
            <view class="meta">
              <text class="type-tag" :class="o.type">{{ typeText(o.type) }}</text>
              <text v-if="o.goods.mode === 'sell'" class="price">¥{{ formatPrice(o.goods.price) }}</text>
            </view>
          </view>
          <text class="status" :class="o.status">{{ o.status_text }}</text>
        </view>
        <view class="buyer-row">
          <text class="buyer">买家：{{ o.other.nickname }}</text>
          <text class="time">{{ timeAgo(o.created_at) }}</text>
        </view>
        <view v-if="o.message" class="msg">对方留言：{{ o.message }}</view>
        <view class="actions">
          <text class="btn" @tap="goChat(o)">联系买家</text>
          <text v-if="o.status === 'pending'" class="btn primary" @tap="change(o.id, 'accept')">接受</text>
          <text v-if="o.status === 'pending' || o.status === 'accepted'" class="btn primary" @tap="change(o.id, 'done')">完成交易</text>
          <text v-if="o.status === 'pending' || o.status === 'accepted'" class="btn danger" @tap="change(o.id, 'cancel')">拒绝</text>
        </view>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">
      <text class="empty-icon">💰</text>
      <text class="empty-text">还没有卖出/换出的物品</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice, timeAgo } from '@/utils/format'
import { orderTypeMap } from '@/utils/constants'
import { getSoldOrders, updateOrderStatus } from '@/api/orders'

const list = ref([])
const loading = ref(true)
const typeText = t => orderTypeMap[t] || t

onShow(load)

async function load() {
  try {
    list.value = await getSoldOrders()
  } catch (e) {}
  loading.value = false
}

const goDetail = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
const goChat = o => {
  uni.navigateTo({ url: '/pages/chat/chat?userId=' + o.other.id + '&goodsId=' + o.goods_id })
}

async function change(id, action) {
  const texts = {
    accept: '接受后双方可继续沟通交易细节',
    done: '确认交易完成？物品将标记为已售出',
    cancel: '确定拒绝这次交易意向吗？'
  }
  const res = await uni.showModal({ title: '提示', content: texts[action], confirmColor: action === 'cancel' ? '#fa5151' : '#ffb300' })
  if (!res.confirm) return
  await updateOrderStatus(id, action)
  uni.showToast({ title: action === 'accept' ? '已接受' : action === 'done' ? '交易完成' : '已拒绝', icon: 'none' })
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
  background: #ffffff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}
.head {
  display: flex;
  align-items: center;
}
.thumb {
  width: 120rpx;
  height: 120rpx;
  border-radius: 12rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}
.title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.meta {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
}
.type-tag {
  font-size: 20rpx;
  padding: 2rpx 12rpx;
  border-radius: 8rpx;
  margin-right: 12rpx;
}
.type-tag.buy {
  background: #e8f1ff;
  color: #3a7be0;
}
.type-tag.exchange {
  background: #fff6d8;
  color: #a97500;
}
.price {
  font-size: 28rpx;
  font-weight: 700;
  color: #ff5000;
}
.status {
  font-size: 22rpx;
  flex-shrink: 0;
  margin-left: 12rpx;
}
.status.pending {
  color: #ff9800;
}
.status.accepted {
  color: #2e9e5b;
}
.status.done {
  color: #888888;
}
.status.canceled {
  color: #b0b0b0;
}
.buyer-row {
  display: flex;
  justify-content: space-between;
  margin-top: 16rpx;
  padding-top: 14rpx;
  border-top: 1rpx solid #f5f5f5;
}
.buyer {
  font-size: 24rpx;
  color: #888888;
}
.time {
  font-size: 22rpx;
  color: #b0b0b0;
}
.msg {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #999999;
  line-height: 1.5;
}
.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16rpx;
}
.btn {
  font-size: 24rpx;
  color: #555555;
  border: 2rpx solid #e0e0e0;
  border-radius: 28rpx;
  padding: 8rpx 24rpx;
  margin-left: 16rpx;
}
.btn.primary {
  color: #a97500;
  border-color: #ffc300;
  background: #fffdf5;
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
</style>
