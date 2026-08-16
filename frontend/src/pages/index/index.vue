<template>
  <view class="page">
    <!-- 顶部：学校名 + 搜索框 -->
    <view class="header">
      <view class="header-top">
        <text class="campus">🏫 {{ campusName }}</text>
        <view class="search-box" @tap="goSearch">
          <text class="search-icon">🔍</text>
          <text class="search-placeholder">搜一搜校园好物</text>
        </view>
      </view>
      <!-- 分类导航 -->
      <scroll-view scroll-x class="cat-scroll" :show-scrollbar="false">
        <view
          v-for="c in categories"
          :key="c.id"
          class="cat-item"
          :class="{ active: category === c.id }"
          @tap="selectCategory(c.id)"
        >
          <view class="cat-icon" :class="{ 'icon-active': category === c.id }">{{ c.icon }}</view>
          <text class="cat-name">{{ c.name }}</text>
        </view>
      </scroll-view>
    </view>

    <!-- 筛选栏 -->
    <view class="filter-bar">
      <text class="f-item" :class="{ on: sort === 'new' }" @tap="setSort('new')">最新</text>
      <text class="f-item" :class="{ on: sort !== 'new' }" @tap="togglePrice">
        价格<text class="arrow">{{ sort === 'price_desc' ? '↓' : sort === 'price_asc' ? '↑' : '' }}</text>
      </text>
      <view class="f-item ex" @tap="toggleExchange">
        <view class="checkbox" :class="{ checked: exchangeOnly }">{{ exchangeOnly ? '✓' : '' }}</view>
        <text :class="{ 'ex-on': exchangeOnly }">只看置换</text>
      </view>
    </view>

    <!-- 瀑布流列表 -->
    <view class="waterfall" v-if="list.length > 0">
      <goods-card v-for="item in list" :key="item.id" :item="item" />
    </view>
    <view class="empty" v-else-if="!loading">
      <text class="empty-icon">🧺</text>
      <text class="empty-text">暂无相关闲置</text>
      <text class="empty-sub">去发布第一件闲置吧</text>
    </view>

    <view class="load-tip" v-if="list.length > 0">
      <text v-if="loading">加载中...</text>
      <text v-else-if="hasMore">上拉加载更多</text>
      <text v-else>· 到底啦 ·</text>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onReachBottom, onPullDownRefresh, onShow } from '@dcloudio/uni-app'
import GoodsCard from '@/components/GoodsCard.vue'
import config from '@/config'
import { categories } from '@/utils/constants'
import { getGoods } from '@/api/goods'

const campusName = config.CAMPUS_NAME
const list = ref([])
const page = ref(1)
const hasMore = ref(true)
const loading = ref(false)
const category = ref('all')
const sort = ref('new')
const exchangeOnly = ref(false)

async function load(reset) {
  if (loading.value) return
  if (reset) {
    page.value = 1
    hasMore.value = true
  }
  loading.value = true
  try {
    const data = await getGoods({
      page: page.value,
      pageSize: 10,
      category: category.value,
      sort: sort.value,
      exchangeOnly: exchangeOnly.value ? 1 : 0
    })
    if (reset) list.value = data.list
    else list.value = list.value.concat(data.list)
    hasMore.value = data.hasMore
    if (data.list.length > 0) page.value = page.value + 1
  } catch (e) {}
  loading.value = false
  uni.stopPullDownRefresh()
}

const selectCategory = id => { category.value = id; load(true) }
const setSort = s => { sort.value = s; load(true) }
const togglePrice = () => { sort.value = sort.value === 'price_desc' ? 'price_asc' : 'price_desc'; load(true) }
const toggleExchange = () => { exchangeOnly.value = !exchangeOnly.value; load(true) }
const goSearch = () => uni.navigateTo({ url: '/pages/search/search' })

onLoad(() => load(true))
onShow(() => { if (list.value.length === 0) load(true) })
onReachBottom(() => { if (hasMore.value && !loading.value) load(false) })
onPullDownRefresh(() => load(true))
</script>

<style>
.page {
  min-height: 100vh;
}
/* 顶部 */
.header {
  background: #ffffff;
  padding-top: var(--status-bar-height);
  box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.03);
  position: sticky;
  top: 0;
  z-index: 10;
}
.header-top {
  display: flex;
  align-items: center;
  padding: 16rpx 24rpx 12rpx;
}
.campus {
  font-size: 30rpx;
  font-weight: 700;
  color: #333333;
  margin-right: 20rpx;
  flex-shrink: 0;
}
.search-box {
  flex: 1;
  display: flex;
  align-items: center;
  background: #f2f3f5;
  border-radius: 40rpx;
  height: 64rpx;
  padding: 0 24rpx;
}
.search-icon {
  font-size: 26rpx;
  margin-right: 10rpx;
}
.search-placeholder {
  font-size: 26rpx;
  color: #b0b0b0;
}
/* 分类 */
.cat-scroll {
  white-space: nowrap;
  padding: 4rpx 8rpx 16rpx;
}
.cat-item {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  width: 110rpx;
  margin: 0 6rpx;
}
.cat-icon {
  width: 84rpx;
  height: 84rpx;
  border-radius: 50%;
  background: #f6f7f9;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 40rpx;
}
.icon-active {
  background: #fff6d8;
}
.cat-name {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #666666;
}
.cat-item.active .cat-name {
  color: #ffb300;
  font-weight: 600;
}
/* 筛选栏 */
.filter-bar {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 4rpx 24rpx;
  border-bottom: 1rpx solid #f5f5f5;
  height: 76rpx;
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
.arrow {
  font-size: 22rpx;
  margin-left: 4rpx;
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
/* 瀑布流 */
.waterfall {
  column-count: 2;
  column-gap: 16rpx;
  padding: 16rpx 20rpx 0;
}
@media (min-width: 900px) {
  .waterfall {
    column-count: 3;
  }
}
@media (min-width: 1250px) {
  .waterfall {
    column-count: 4;
  }
}
/* 空状态 */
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
.load-tip {
  text-align: center;
  padding: 24rpx 0 40rpx;
  font-size: 24rpx;
  color: #b0b0b0;
}
</style>
