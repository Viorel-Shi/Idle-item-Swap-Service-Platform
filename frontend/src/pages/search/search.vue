<template>
  <view class="page">
    <!-- 搜索输入 -->
    <view class="search-header">
      <view class="input-box">
        <text class="icon">🔍</text>
        <input
          v-model="keyword"
          class="input"
          placeholder="搜一搜校园好物"
          confirm-type="search"
          focus
          @confirm="doSearch"
        />
        <text v-if="keyword" class="clear" @tap="clearKeyword">✕</text>
      </view>
      <text class="btn" @tap="doSearch">搜索</text>
    </view>

    <!-- 搜索历史 -->
    <view v-if="history.length > 0 && !searched" class="section">
      <view class="section-head">
        <text class="section-title">搜索历史</text>
        <text class="clear-btn" @tap="clearHistory">🗑 清空</text>
      </view>
      <view class="chips">
        <text v-for="h in history" :key="h" class="chip" @tap="tapHistory(h)">{{ h }}</text>
      </view>
    </view>

    <!-- 热门搜索 -->
    <view v-if="!searched" class="section">
      <view class="section-head">
        <text class="section-title">大家都在搜</text>
      </view>
      <view class="chips">
        <text v-for="h in hotWords" :key="h" class="chip" @tap="tapHistory(h)">{{ h }}</text>
      </view>
    </view>

    <!-- 结果 -->
    <template v-if="searched">
      <view class="filter-bar">
        <text class="f-item" :class="{ on: sort === 'new' }" @tap="setSort('new')">最新</text>
        <text class="f-item" :class="{ on: sort !== 'new' }" @tap="togglePrice">
          价格<text>{{ sort === 'price_desc' ? '↓' : sort === 'price_asc' ? '↑' : '' }}</text>
        </text>
        <view class="f-item ex" @tap="toggleExchange">
          <view class="checkbox" :class="{ checked: exchangeOnly }">{{ exchangeOnly ? '✓' : '' }}</view>
          <text :class="{ 'ex-on': exchangeOnly }">只看置换</text>
        </view>
      </view>

      <view v-if="list.length > 0" class="result-list">
        <view v-for="item in list" :key="item.id" class="result-item" @tap="goDetail(item.id)">
          <image class="thumb" :src="imgUrl(item.images && item.images[0])" mode="aspectFill" lazy-load />
          <view class="info">
            <view class="title clamp2">{{ item.title }}</view>
            <view class="meta-row">
              <text v-if="item.mode === 'exchange'" class="price-ex">置换</text>
              <text v-else class="price">¥{{ formatPrice(item.price) }}</text>
              <text class="loc">{{ item.location }}</text>
            </view>
            <view class="seller-row">
              <text class="nick">{{ item.seller && item.seller.nickname }}</text>
              <text class="time">{{ timeAgo(item.created_at) }}</text>
            </view>
          </view>
        </view>
      </view>
      <view v-else-if="!loading" class="empty">
        <text class="empty-icon">🔍</text>
        <text class="empty-text">没有找到相关物品，换个关键词试试</text>
      </view>
      <view v-if="list.length > 0" class="load-tip">
        <text v-if="loading">加载中...</text>
        <text v-else-if="hasMore">上拉加载更多</text>
        <text v-else>· 到底啦 ·</text>
      </view>
    </template>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onReachBottom } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice, timeAgo } from '@/utils/format'
import { getGoods } from '@/api/goods'

const HISTORY_KEY = 'search_history'
const hotWords = ['iPad', '教材', '自行车', '机械键盘', '台灯', '考研', '耳机', '显示器']

const keyword = ref('')
const searched = ref(false)
const history = ref(uni.getStorageSync(HISTORY_KEY) || [])
const list = ref([])
const page = ref(1)
const hasMore = ref(true)
const loading = ref(false)
const sort = ref('new')
const exchangeOnly = ref(false)

function saveHistory(word) {
  if (!word) return
  const arr = history.value.filter(h => h !== word)
  arr.unshift(word)
  history.value = arr.slice(0, 10)
  uni.setStorageSync(HISTORY_KEY, history.value)
}

const clearKeyword = () => { keyword.value = '' }
const clearHistory = () => {
  history.value = []
  uni.removeStorageSync(HISTORY_KEY)
}

const tapHistory = word => {
  keyword.value = word
  doSearch()
}

async function doSearch() {
  const word = keyword.value.trim()
  if (!word) {
    uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
    return
  }
  saveHistory(word)
  searched.value = true
  page.value = 1
  hasMore.value = true
  await load(true)
}

async function load(reset) {
  if (loading.value) return
  loading.value = true
  try {
    const data = await getGoods({
      page: page.value,
      pageSize: 10,
      keyword: keyword.value.trim(),
      sort: sort.value,
      exchangeOnly: exchangeOnly.value ? 1 : 0
    })
    if (reset) list.value = data.list
    else list.value = list.value.concat(data.list)
    hasMore.value = data.hasMore
    if (data.list.length > 0) page.value = page.value + 1
  } catch (e) {}
  loading.value = false
}

const setSort = s => { sort.value = s; load(true) }
const togglePrice = () => { sort.value = sort.value === 'price_desc' ? 'price_asc' : 'price_desc'; load(true) }
const toggleExchange = () => { exchangeOnly.value = !exchangeOnly.value; load(true) }
const goDetail = id => uni.navigateTo({ url: '/pages/detail/detail?id=' + id })

onReachBottom(() => {
  if (searched.value && hasMore.value && !loading.value) load(false)
})
</script>

<style>
.page {
  min-height: 100vh;
}
.search-header {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx;
  background: #ffffff;
}
.input-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: #f2f3f5;
  border-radius: 40rpx;
  height: 68rpx;
  padding: 0 24rpx;
}
.icon {
  font-size: 26rpx;
  margin-right: 10rpx;
}
.input {
  flex: 1;
  font-size: 26rpx;
  height: 100%;
}
.clear {
  color: #b0b0b0;
  font-size: 26rpx;
  padding: 0 4rpx;
}
.btn {
  margin-left: 20rpx;
  font-size: 28rpx;
  color: #333333;
  font-weight: 600;
}
.section {
  padding: 28rpx 24rpx 0;
}
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20rpx;
}
.section-title {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.clear-btn {
  font-size: 24rpx;
  color: #b0b0b0;
}
.chips {
  display: flex;
  flex-wrap: wrap;
}
.chip {
  background: #ffffff;
  border-radius: 28rpx;
  padding: 12rpx 28rpx;
  font-size: 24rpx;
  color: #666666;
  margin: 0 16rpx 16rpx 0;
}
.filter-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 0 24rpx;
  height: 80rpx;
  border-bottom: 1rpx solid #f5f5f5;
}
.f-item {
  font-size: 26rpx;
  color: #666666;
  margin-right: 44rpx;
  display: flex;
  align-items: center;
}
.f-item.on {
  color: #333333;
  font-weight: 600;
}
.f-item.ex {
  margin-left: auto;
  margin-right: 0;
}
.checkbox {
  width: 32rpx;
  height: 32rpx;
  border-radius: 8rpx;
  border: 2rpx solid #d0d0d0;
  margin-right: 8rpx;
  font-size: 22rpx;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.checkbox.checked {
  background: #ffc300;
  border-color: #ffc300;
}
.ex-on {
  color: #333333;
  font-weight: 600;
}
.result-list {
  padding: 0 24rpx;
}
.result-item {
  display: flex;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #f5f5f5;
}
.thumb {
  width: 180rpx;
  height: 180rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
  background: #f0f0f0;
}
.info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.title {
  font-size: 28rpx;
  color: #333333;
  line-height: 1.4;
}
.meta-row {
  display: flex;
  align-items: center;
  margin-top: auto;
}
.price {
  font-size: 32rpx;
  font-weight: 700;
  color: #ff5000;
}
.price-ex {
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
  flex: 1;
  text-align: right;
}
.seller-row {
  display: flex;
  justify-content: space-between;
  margin-top: 10rpx;
}
.nick {
  font-size: 22rpx;
  color: #888888;
}
.time {
  font-size: 22rpx;
  color: #b0b0b0;
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 140rpx 0;
}
.empty-icon {
  font-size: 88rpx;
}
.empty-text {
  margin-top: 20rpx;
  font-size: 26rpx;
  color: #888888;
}
.load-tip {
  text-align: center;
  padding: 24rpx 0 40rpx;
  font-size: 24rpx;
  color: #b0b0b0;
}
</style>
