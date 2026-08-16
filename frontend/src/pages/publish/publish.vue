<template>
  <view class="page">
    <!-- 图片上传 -->
    <view class="card">
      <view class="label">物品图片 <text class="hint">（{{ images.length }}/9）</text></view>
      <view class="img-grid">
        <view v-for="(img, i) in images" :key="i" class="img-cell">
          <image class="img" :src="imgUrl(img)" mode="aspectFill" @tap="preview(i)" />
          <view class="del" @tap.stop="removeImage(i)">✕</view>
        </view>
        <view v-if="images.length < 9" class="img-cell add" @tap="chooseImage">
          <text class="add-icon">＋</text>
          <text class="add-text">添加图片</text>
        </view>
      </view>
    </view>

    <!-- 基本信息 -->
    <view class="card">
      <view class="field">
        <text class="label">物品名称</text>
        <input v-model="form.title" class="input" placeholder="例如：九成新 iPad 2021" maxlength="50" />
      </view>
      <view class="field">
        <text class="label">分类</text>
        <picker :range="categories" range-key="name" @change="onCategory">
          <view class="picker-value">
            <text :class="{ placeholder: !form.categoryName }">{{ form.categoryName || '请选择分类' }}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
      <view class="field">
        <text class="label">交易方式</text>
        <view class="seg">
          <view class="seg-item" :class="{ on: form.mode === 'sell' }" @tap="form.mode = 'sell'">💰 出售</view>
          <view class="seg-item" :class="{ on: form.mode === 'exchange' }" @tap="form.mode = 'exchange'">🔄 置换</view>
        </view>
      </view>
      <view v-if="form.mode === 'sell'" class="field">
        <text class="label">价格</text>
        <view class="price-input-box">
          <text class="rmb">¥</text>
          <input v-model="form.price" class="input" type="digit" placeholder="0.00" />
        </view>
      </view>
      <view v-else class="field">
        <text class="label">想换什么</text>
        <input v-model="form.wantExchange" class="input" placeholder="例如：想换一个小风扇" maxlength="100" />
      </view>
      <view class="field">
        <text class="label">校园位置</text>
        <picker :range="locations" @change="onLocation">
          <view class="picker-value">
            <text :class="{ placeholder: !form.location }">{{ form.location || '选择交易地点' }}</text>
            <text class="arrow">›</text>
          </view>
        </picker>
      </view>
    </view>

    <!-- 描述 -->
    <view class="card">
      <view class="label">物品描述</view>
      <textarea
        v-model="form.description"
        class="textarea"
        placeholder="新旧程度、入手渠道、转手原因…描述越详细越容易出手哦"
        maxlength="500"
      />
      <view class="count">{{ form.description.length }}/500</view>
    </view>

    <!-- 提示 -->
    <view class="tips">
      <text>· 置换模式无需金钱，与同学面对面交换闲置</text>
      <text>· 请文明交易，注意甄别信息，谨防诈骗</text>
    </view>

    <view class="submit-bar">
      <view class="submit-btn" :class="{ disabled: submitting }" @tap="submit">
        {{ submitting ? '发布中...' : (editId ? '保存修改' : '立即发布') }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { imgUrl } from '@/utils/url'
import { categories, categoryMap, locations } from '@/utils/constants'
import { requireLogin, auth } from '@/store/auth'
import { uploadImage } from '@/api/request'
import { createGoods, updateGoods, getGoodsDetail } from '@/api/goods'

const images = ref([])
const submitting = ref(false)
const editId = ref(0)

const form = reactive({
  title: '',
  category: '',
  categoryName: '',
  mode: 'sell',
  price: '',
  wantExchange: '',
  location: '',
  description: ''
})

onShow(() => {
  if (!auth.token && !editId.value) requireLogin()
})

onLoad(opt => {
  if (opt.id) {
    editId.value = Number(opt.id)
    uni.setNavigationBarTitle({ title: '编辑闲置' })
    loadGoods()
  }
})

async function loadGoods() {
  const g = await getGoodsDetail(editId.value)
  form.title = g.title
  form.category = g.category
  form.categoryName = categoryMap[g.category] ? categoryMap[g.category].name : ''
  form.mode = g.mode
  form.price = g.mode === 'sell' ? String(g.price) : ''
  form.wantExchange = g.want_exchange || ''
  form.location = g.location
  form.description = g.description
  images.value = g.images.slice()
}

function chooseImage() {
  if (!requireLogin()) return
  uni.chooseImage({
    count: 9 - images.value.length,
    sizeType: ['compressed'],
    success: async res => {
      uni.showLoading({ title: '上传中...', mask: true })
      try {
        for (const path of res.tempFilePaths) {
          const url = await uploadImage(path)
          images.value.push(url)
        }
      } catch (e) {}
      uni.hideLoading()
    }
  })
}

const removeImage = i => images.value.splice(i, 1)
const preview = i => {
  uni.previewImage({ urls: images.value.map(imgUrl), current: i })
}
const onCategory = e => {
  const idx = Number(e.detail.value)
  form.category = categories[idx].id
  form.categoryName = categories[idx].name
}
const onLocation = e => {
  form.location = locations[Number(e.detail.value)]
}

async function submit() {
  if (submitting.value) return
  if (!requireLogin()) return
  if (images.value.length === 0) return uni.showToast({ title: '请至少上传一张图片', icon: 'none' })
  if (!form.title.trim()) return uni.showToast({ title: '请填写物品名称', icon: 'none' })
  if (!form.category) return uni.showToast({ title: '请选择分类', icon: 'none' })
  if (form.mode === 'sell') {
    const price = Number(form.price)
    if (!price || price <= 0) return uni.showToast({ title: '请填写合理的价格', icon: 'none' })
  } else {
    if (!form.wantExchange.trim()) return uni.showToast({ title: '请填写想换什么', icon: 'none' })
  }

  const data = {
    title: form.title.trim(),
    category: form.category,
    mode: form.mode,
    price: form.mode === 'sell' ? Number(form.price) : 0,
    wantExchange: form.mode === 'exchange' ? form.wantExchange.trim() : '',
    description: form.description.trim(),
    location: form.location,
    images: images.value
  }

  submitting.value = true
  try {
    if (editId.value) {
      await updateGoods(editId.value, data)
      uni.showToast({ title: '已保存', icon: 'success' })
      setTimeout(() => uni.navigateBack(), 800)
    } else {
      await createGoods(data)
      uni.showToast({ title: '发布成功', icon: 'success' })
      setTimeout(() => {
        uni.switchTab({ url: '/pages/index/index' })
        resetForm()
      }, 900)
    }
  } catch (e) {}
  submitting.value = false
}

function resetForm() {
  images.value = []
  form.title = ''
  form.category = ''
  form.categoryName = ''
  form.mode = 'sell'
  form.price = ''
  form.wantExchange = ''
  form.location = ''
  form.description = ''
  editId.value = 0
}
</script>

<style>
.page {
  min-height: 100vh;
  padding: 20rpx 0 180rpx;
}
.card {
  background: #ffffff;
  border-radius: 16rpx;
  margin: 0 20rpx 20rpx;
  padding: 24rpx;
}
.label {
  font-size: 28rpx;
  font-weight: 600;
  color: #333333;
}
.hint {
  font-size: 22rpx;
  color: #b0b0b0;
  font-weight: 400;
  margin-left: 8rpx;
}
.img-grid {
  display: flex;
  flex-wrap: wrap;
  margin-top: 20rpx;
}
.img-cell {
  position: relative;
  width: 200rpx;
  height: 200rpx;
  border-radius: 12rpx;
  overflow: hidden;
  margin: 0 16rpx 16rpx 0;
}
.img {
  width: 100%;
  height: 100%;
}
.del {
  position: absolute;
  top: 0;
  right: 0;
  width: 44rpx;
  height: 44rpx;
  background: rgba(0, 0, 0, 0.5);
  color: #ffffff;
  font-size: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom-left-radius: 12rpx;
}
.img-cell.add {
  border: 2rpx dashed #d0d0d0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #fafafa;
  box-sizing: border-box;
}
.add-icon {
  font-size: 56rpx;
  color: #b0b0b0;
  line-height: 1;
}
.add-text {
  margin-top: 10rpx;
  font-size: 22rpx;
  color: #b0b0b0;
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
  font-weight: 500;
}
.input {
  flex: 1;
  font-size: 28rpx;
  text-align: right;
}
.picker-value {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: 28rpx;
  color: #333333;
}
.picker-value .placeholder {
  color: #b0b0b0;
}
.arrow {
  margin-left: 8rpx;
  color: #c0c0c0;
  font-size: 30rpx;
}
.seg {
  flex: 1;
  display: flex;
  background: #f2f3f5;
  border-radius: 12rpx;
  padding: 6rpx;
}
.seg-item {
  flex: 1;
  text-align: center;
  padding: 14rpx 0;
  font-size: 26rpx;
  color: #666666;
  border-radius: 10rpx;
}
.seg-item.on {
  background: #ffc300;
  color: #5c4300;
  font-weight: 600;
}
.price-input-box {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.rmb {
  font-size: 32rpx;
  font-weight: 700;
  color: #ff5000;
  margin-right: 8rpx;
}
.price-input-box .input {
  width: 300rpx;
  flex: none;
}
.textarea {
  width: 100%;
  height: 220rpx;
  margin-top: 16rpx;
  font-size: 26rpx;
  line-height: 1.6;
  box-sizing: border-box;
}
.count {
  text-align: right;
  font-size: 22rpx;
  color: #b0b0b0;
  margin-top: 4rpx;
}
.tips {
  padding: 0 32rpx;
}
.tips text {
  display: block;
  font-size: 22rpx;
  color: #b0b0b0;
  line-height: 1.8;
}
.submit-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: var(--window-bottom, 0);
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.04);
}
/* #ifdef H5 */
@media (min-width: 768px) {
  .submit-bar {
    left: 50%;
    transform: translateX(-50%);
    width: 100%;
    max-width: 820px;
    box-sizing: border-box;
  }
}
/* #endif */
.submit-btn {
  background: linear-gradient(90deg, #ffd000, #ffc300);
  color: #5c4300;
  font-size: 30rpx;
  font-weight: 700;
  text-align: center;
  border-radius: 44rpx;
  height: 84rpx;
  line-height: 84rpx;
}
.submit-btn.disabled {
  opacity: 0.6;
}
</style>
