<template>
  <view class="page">
    <!-- 统计 -->
    <view class="stats">
      <view class="stat">
        <text class="num">{{ stats.users }}</text>
        <text class="label">注册用户</text>
      </view>
      <view class="stat">
        <text class="num">{{ stats.goods }}</text>
        <text class="label">物品总数</text>
      </view>
      <view class="stat">
        <text class="num">{{ stats.onGoods }}</text>
        <text class="label">在售</text>
      </view>
      <view class="stat">
        <text class="num">{{ stats.orders }}</text>
        <text class="label">交易订单</text>
      </view>
    </view>

    <!-- 筛选 -->
    <view class="toolbar">
      <view class="search-box">
        <text class="icon">🔍</text>
        <input v-model="keyword" class="input" placeholder="物品名称 / 卖家昵称" confirm-type="search" @confirm="reload" />
      </view>
      <view class="tabs">
        <text class="tab" :class="{ on: status === '' }" @tap="setStatus('')">全部</text>
        <text class="tab" :class="{ on: status === 'on' }" @tap="setStatus('on')">在售</text>
        <text class="tab" :class="{ on: status === 'off' }" @tap="setStatus('off')">已下架</text>
        <text class="tab" :class="{ on: status === 'sold' }" @tap="setStatus('sold')">已售出</text>
      </view>
    </view>

    <!-- 列表 -->
    <view v-if="list.length > 0" class="list">
      <view v-for="item in list" :key="item.id" class="item">
        <image class="thumb" :src="imgUrl(item.images && item.images[0])" mode="aspectFill" @tap="goDetail(item.id)" />
        <view class="info">
          <view class="top">
            <text class="title ellipsis">{{ item.title }}</text>
            <text class="status" :class="item.status">{{ item.status_text }}</text>
          </view>
          <view class="meta">
            <text class="seller">卖家：{{ item.seller_nickname }}</text>
            <text v-if="item.mode === 'sell'" class="price">¥{{ formatPrice(item.price) }}</text>
            <text v-else class="ex">置换</text>
            <text class="time">{{ timeAgo(item.created_at) }}</text>
          </view>
          <view v-if="item.status === 'off' && item.off_reason" class="reason">下架原因：{{ item.off_reason }}</view>
          <view class="actions">
            <text class="btn" @tap="goDetail(item.id)">查看</text>
            <text v-if="item.status === 'on'" class="btn danger" @tap="takeDown(item)">违规下架</text>
            <text v-else-if="item.status === 'off'" class="btn primary" @tap="relist(item.id)">恢复上架</text>
          </view>
        </view>
      </view>
    </view>
    <view v-else-if="!loading" class="empty">
      <text class="empty-icon">🛡️</text>
      <text class="empty-text">没有符合条件的物品</text>
    </view>
    <view v-if="list.length > 0" class="load-tip">
      <text v-if="loading">加载中...</text>
      <text v-else-if="hasMore" @tap="loadMore">加载更多</text>
      <text v-else>· 到底啦 ·</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow, onReachBottom } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice, timeAgo } from '@/utils/format'
import { getAdminStats, getAdminGoods, setAdminGoodsStatus } from '@/api/admin'

const stats = ref({ users: 0, goods: 0, onGoods: 0, orders: 0 })
const keyword = ref('')
const status = ref('')
const list = ref([])
const page = ref(1)
const hasMore = ref(true)
const loading = ref(false)

onShow(() => {
  loadStats()
  reload()
})

async function loadStats() {
  try {
    stats.value = await getAdminStats()
  } catch (e) {}
}

async function load(reset) {
  if (loading.value) return
  loading.value = true
  try {
    const data = await getAdminGoods({ page: page.value, pageSize: 20, keyword: keyword.value.trim(), status: status.value })
    if (reset) list.value = data.list
    else list.value = list.value.concat(data.list)
    hasMore.value = data.hasMore
    if (data.list.length > 0) page.value = page.value + 1
  } catch (e) {}
  loading.value = false
}

function reload() {
  page.value = 1
  hasMore.value = true
  load(true)
}
const setStatus = s => { status.value = s; reload() }
const loadMore = () => { if (hasMore.value) load(false) }
onReachBottom(loadMore)

const goDetail = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })

async function takeDown(item) {
  const res = await uni.showModal({
    title: '违规下架',
    editable: true,
    placeholderText: '请填写下架原因（必填）',
    confirmColor: '#fa5151',
    confirmText: '确认下架'
  })
  if (!res.confirm) return
  const reason = (res.content || '').trim()
  if (!reason) return uni.showToast({ title: '请填写下架原因', icon: 'none' })
  await setAdminGoodsStatus(item.id, 'off', reason)
  uni.showToast({ title: '已下架', icon: 'success' })
  loadStats()
  reload()
}

async function relist(id) {
  await setAdminGoodsStatus(id, 'on', '')
  uni.showToast({ title: '已恢复上架', icon: 'success' })
  loadStats()
  reload()
}
</script>

<style>
.page {
  min-height: 100vh;
  padding-bottom: 40rpx;
}
.stats {
  display: flex;
  background: #ffffff;
  padding: 28rpx 0;
  margin-bottom: 20rpx;
}
.stat {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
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
.toolbar {
  background: #ffffff;
  padding: 20rpx 24rpx;
}
.search-box {
  display: flex;
  align-items: center;
  background: #f2f3f5;
  border-radius: 36rpx;
  height: 64rpx;
  padding: 0 24rpx;
}
.icon {
  font-size: 24rpx;
  margin-right: 10rpx;
}
.input {
  flex: 1;
  font-size: 26rpx;
}
.tabs {
  display: flex;
  margin-top: 20rpx;
}
.tab {
  font-size: 24rpx;
  color: #666666;
  padding: 8rpx 28rpx;
  border-radius: 28rpx;
  margin-right: 16rpx;
  background: #f6f7f9;
}
.tab.on {
  background: #fff6d8;
  color: #a97500;
  font-weight: 600;
}
.list {
  padding: 20rpx 24rpx 0;
}
.item {
  display: flex;
  background: #ffffff;
  border-radius: 16rpx;
  padding: 20rpx;
  margin-bottom: 20rpx;
}
.thumb {
  width: 140rpx;
  height: 140rpx;
  border-radius: 12rpx;
  background: #f0f0f0;
  flex-shrink: 0;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}
.top {
  display: flex;
  align-items: center;
}
.title {
  flex: 1;
  font-size: 26rpx;
  font-weight: 600;
  color: #333333;
}
.status {
  font-size: 20rpx;
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
  margin-left: 12rpx;
  flex-shrink: 0;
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
  margin-top: 12rpx;
  flex-wrap: wrap;
}
.seller {
  font-size: 22rpx;
  color: #888888;
  margin-right: 16rpx;
}
.price {
  font-size: 26rpx;
  font-weight: 700;
  color: #ff5000;
  margin-right: 16rpx;
}
.ex {
  font-size: 20rpx;
  color: #a97500;
  background: #fff6d8;
  border: 1rpx solid #ffe58a;
  padding: 2rpx 10rpx;
  border-radius: 6rpx;
  margin-right: 16rpx;
}
.time {
  font-size: 20rpx;
  color: #b0b0b0;
  margin-left: auto;
}
.reason {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #fa5151;
}
.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 14rpx;
}
.btn {
  font-size: 22rpx;
  color: #555555;
  border: 2rpx solid #e0e0e0;
  border-radius: 26rpx;
  padding: 6rpx 22rpx;
  margin-left: 14rpx;
}
.btn.danger {
  color: #fa5151;
  border-color: #ffb3b3;
}
.btn.primary {
  color: #a97500;
  border-color: #ffc300;
  background: #fffdf5;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 140rpx 0;
}
.empty-icon {
  font-size: 96rpx;
}
.empty-text {
  margin-top: 24rpx;
  font-size: 28rpx;
  color: #888888;
}
.load-tip {
  text-align: center;
  padding: 20rpx 0;
  font-size: 24rpx;
  color: #b0b0b0;
}
</style>
