// 分类 / 位置 / 状态等常量
export const categories = [
  { id: 'all', name: '全部', icon: '🧺' },
  { id: 'digital', name: '数码产品', icon: '📱' },
  { id: 'book', name: '教材书籍', icon: '📚' },
  { id: 'life', name: '生活用品', icon: '🧴' },
  { id: 'cloth', name: '服饰鞋包', icon: '👟' },
  { id: 'sport', name: '运动户外', icon: '⚽' },
  { id: 'beauty', name: '美妆个护', icon: '💄' },
  { id: 'other', name: '其他闲置', icon: '🎁' }
]

export const categoryMap = {}
categories.forEach(c => { categoryMap[c.id] = c })

export const locations = [
  '东区学生公寓', '西区学生公寓', '图书馆一楼', '第一食堂', '第二食堂',
  '体育馆', '学生活动中心', '教学楼A区', '快递站', '其他'
]

export const genders = ['保密', '男', '女']

export const goodsStatusMap = { on: '在售', off: '已下架', sold: '已售出' }
export const orderStatusMap = { pending: '待确认', accepted: '已接受', done: '已完成', canceled: '已取消' }
export const orderTypeMap = { buy: '购买', exchange: '置换' }
