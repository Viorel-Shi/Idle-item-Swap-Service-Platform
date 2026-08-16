<template>
  <view class="page" v-if="goods">
    <!-- 大图轮播 -->
    <swiper class="gallery" circular indicator-dots indicator-active-color="#ffc300">
      <swiper-item v-for="(img, i) in goods.images" :key="i">
        <image class="g-img" :src="imgUrl(img)" mode="aspectFill" />
      </swiper-item>
    </swiper>

    <!-- 价格与标题 -->
    <view class="card">
      <view class="price-row">
        <template v-if="goods.mode === 'exchange'">
          <text class="price-ex">置换 · 以物换物</text>
        </template>
        <template v-else>
          <text class="price">¥{{ formatPrice(goods.price) }}</text>
        </template>
        <text class="views">{{ goods.views }} 人看过</text>
      </view>
      <view class="title">{{ goods.title }}</view>
      <view class="tags">
        <text class="tag">{{ categoryName }}</text>
        <text class="tag">📍 {{ goods.location }}</text>
        <text class="tag">{{ timeAgo(goods.created_at) }}发布</text>
      </view>
      <view class="divider"></view>
      <view class="desc-label">物品描述</view>
      <view class="desc">{{ goods.description || '卖家很懒，什么都没写~' }}</view>
      <view v-if="goods.mode === 'exchange'" class="want-ex">
        <text class="want-label">希望置换</text>
        <text class="want-text">{{ goods.want_exchange || '都可以聊聊' }}</text>
      </view>
    </view>

    <!-- 发布者卡片 -->
    <view class="card seller-card">
      <image class="avatar" :src="imgUrl(goods.seller.avatar)" mode="aspectFill" />
      <view class="seller-info">
        <view class="nick">{{ goods.seller.nickname }}</view>
        <view class="college">{{ goods.seller.college || '在校学生' }}</view>
      </view>
      <view class="msg-btn" @tap.stop="goChat">私聊</view>
    </view>

    <view class="safe-gap"></view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar" v-if="!isMine">
      <view class="act" @tap="toggleFav">
        <text class="act-icon" :class="{ faved: fav }">{{ fav ? '★' : '☆' }}</text>
        <text class="act-text" :class="{ faved: fav }">{{ fav ? '已收藏' : '收藏' }}</text>
      </view>
      <view class="act" @tap="goChat">
        <text class="act-icon">💬</text>
        <text class="act-text">私聊</text>
      </view>
      <view class="want-btn" @tap="want">
        {{ goods.mode === 'exchange' ? '我想置换' : '我想要' }}
      </view>
    </view>

    <!-- 自己的物品：管理操作 -->
    <view class="bottom-bar" v-else>
      <view class="manage-btn" @tap="editGoods">编辑</view>
      <view class="manage-btn" @tap="toggleStatus">
        {{ goods.status === 'on' ? '下架' : (goods.status === 'sold' ? '重新上架' : '上架') }}
      </view>
      <view class="manage-btn danger" @tap="removeGoods">删除</view>
    </view>
  </view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { formatPrice, timeAgo } from '@/utils/format'
import { categoryMap } from '@/utils/constants'
import { auth, requireLogin } from '@/store/auth'
import { getGoodsDetail, toggleFavorite, setGoodsStatus, deleteGoods } from '@/api/goods'
import { createOrder } from '@/api/orders'

const goodsId = ref(0)
const goods = ref(null)
const fav = ref(false)

const categoryName = computed(() => {
  const c = categoryMap[goods.value && goods.value.category]
  return c ? c.name : '其他'
})
const isMine = computed(() => auth.user && goods.value && auth.user.id === goods.value.user_id)

onLoad(opt => {
  goodsId.value = Number(opt.id)
  load()
})

async function load() {
  try {
    const data = await getGoodsDetail(goodsId.value)
    goods.value = data
    fav.value = !!data.is_favorite
    uni.setNavigationBarTitle({ title: data.title })
  } catch (e) {
    setTimeout(() => uni.navigateBack(), 1200)
  }
}

async function toggleFav() {
  if (!requireLogin()) return
  const res = await toggleFavorite(goodsId.value)
  fav.value = res.favorited
  uni.showToast({ title: res.favorited ? '已收藏' : '已取消收藏', icon: 'none' })
}

const goChat = () => {
  if (!requireLogin()) return
  uni.navigateTo({ url: '/pages/chat/chat?userId=' + goods.value.user_id + '&goodsId=' + goodsId.value })
}

async function want() {
  if (!requireLogin()) return
  const type = goods.value.mode === 'exchange' ? 'exchange' : 'buy'
  const label = type === 'exchange' ? '置换申请' : '求购意向'
  const placeholder = type === 'exchange' ? '说说你想用什么物品交换（选填）' : '想对卖家说的话（选填）'
  const res = await uni.showModal({
    title: label,
    editable: true,
    placeholderText: placeholder,
    confirmText: '发送',
    cancelText: '取消'
  })
  if (!res.confirm) return
  const message = (res.content || '').trim()
  const order = await createOrder({ goodsId: goodsId.value, type, message })
  if (order) {
    uni.showToast({ title: '意向已发送给卖家', icon: 'success' })
    setTimeout(() => {
      uni.navigateTo({ url: '/pages/chat/chat?userId=' + goods.value.user_id + '&goodsId=' + goodsId.value })
    }, 800)
  }
}

const editGoods = () => uni.navigateTo({ url: '/pages/publish/publish?id=' + goodsId.value })

async function toggleStatus() {
  let target = 'off'
  if (goods.value.status !== 'on') target = 'on'
  if (target === 'off') {
    const res = await uni.showModal({
      title: '下架物品',
      editable: true,
      placeholderText: '下架原因（选填）',
      confirmText: '确认下架'
    })
    if (!res.confirm) return
    await setGoodsStatus(goodsId.value, 'off', (res.content || '').trim())
    uni.showToast({ title: '已下架', icon: 'success' })
  } else {
    await setGoodsStatus(goodsId.value, 'on', '')
    uni.showToast({ title: target === 'on' && goods.value.status === 'sold' ? '已重新上架' : '已上架', icon: 'success' })
  }
  load()
}

async function removeGoods() {
  const res = await uni.showModal({ title: '提示', content: '确定删除这件物品吗？', confirmColor: '#fa5151' })
  if (!res.confirm) return
  await deleteGoods(goodsId.value)
  uni.showToast({ title: '已删除', icon: 'success' })
  setTimeout(() => uni.navigateBack(), 800)
}
</script>

<style>
.page {
  min-height: 100vh;
  padding-bottom: 140rpx;
}
.gallery {
  width: 100%;
  height: 750rpx;
  background: #f0f0f0;
}
.g-img {
  width: 100%;
  height: 100%;
}
.card {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 20rpx 20rpx 0;
  padding: 24rpx;
}
.price-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.price {
  font-size: 44rpx;
  font-weight: 700;
  color: #ff5000;
}
.price-ex {
  font-size: 30rpx;
  font-weight: 700;
  color: #a97500;
  background: #fff6d8;
  border: 1rpx solid #ffe58a;
  padding: 6rpx 20rpx;
  border-radius: 10rpx;
}
.views {
  font-size: 22rpx;
  color: #b0b0b0;
}
.title {
  margin-top: 16rpx;
  font-size: 34rpx;
  font-weight: 600;
  color: #333333;
  line-height: 1.4;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  margin-top: 16rpx;
}
.tag {
  font-size: 22rpx;
  color: #888888;
  background: #f6f7f9;
  border-radius: 8rpx;
  padding: 6rpx 14rpx;
  margin: 0 12rpx 12rpx 0;
}
.divider {
  height: 1rpx;
  background: #f0f0f0;
  margin: 12rpx 0 20rpx;
}
.desc-label {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.desc {
  margin-top: 12rpx;
  font-size: 26rpx;
  color: #666666;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-all;
}
.want-ex {
  margin-top: 20rpx;
  background: #fffdf5;
  border: 1rpx solid #ffefb0;
  border-radius: 12rpx;
  padding: 16rpx 20rpx;
  display: flex;
  align-items: center;
}
.want-label {
  font-size: 24rpx;
  color: #a97500;
  flex-shrink: 0;
  margin-right: 12rpx;
  font-weight: 600;
}
.want-text {
  font-size: 24rpx;
  color: #8a6a1a;
  line-height: 1.5;
}
.seller-card {
  display: flex;
  align-items: center;
}
.avatar {
  width: 88rpx;
  height: 88rpx;
  border-radius: 50%;
  flex-shrink: 0;
  background: #f0f0f0;
}
.seller-info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}
.nick {
  font-size: 30rpx;
  font-weight: 600;
  color: #333333;
}
.college {
  margin-top: 8rpx;
  font-size: 22rpx;
  color: #888888;
}
.msg-btn {
  background: #ffc300;
  color: #5c4300;
  font-size: 26rpx;
  font-weight: 600;
  border-radius: 32rpx;
  padding: 12rpx 36rpx;
}
.safe-gap {
  height: 40rpx;
}
.bottom-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  background: #ffffff;
  display: flex;
  align-items: center;
  padding: 14rpx 24rpx;
  padding-bottom: calc(14rpx + env(safe-area-inset-bottom));
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.04);
  z-index: 100;
}
/* #ifdef H5 */
@media (min-width: 768px) {
  .bottom-bar {
    left: 50%;
    transform: translateX(-50%);
    width: 100%;
    max-width: 820px;
  }
}
/* #endif */
.act {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100rpx;
}
.act-icon {
  font-size: 40rpx;
  color: #888888;
  line-height: 1.2;
}
.act-icon.faved {
  color: #ffb300;
}
.act-text {
  font-size: 20rpx;
  color: #888888;
  margin-top: 2rpx;
}
.act-text.faved {
  color: #ffb300;
}
.want-btn {
  flex: 1;
  margin-left: 20rpx;
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 30rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 44rpx;
  height: 80rpx;
  line-height: 80rpx;
}
.manage-btn {
  flex: 1;
  margin: 0 10rpx;
  border: 2rpx solid #e0e0e0;
  color: #555555;
  font-size: 28rpx;
  text-align: center;
  border-radius: 40rpx;
  height: 76rpx;
  line-height: 72rpx;
}
.manage-btn.danger {
  border-color: #ffb3b3;
  color: #fa5151;
}
</style>
