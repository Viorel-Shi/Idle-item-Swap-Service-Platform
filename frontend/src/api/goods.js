import request from './request'

export const getGoods = params => request({ url: '/goods', data: params, auth: false })
export const getGoodsDetail = id => request({ url: '/goods/' + id })
export const createGoods = data => request({ url: '/goods', method: 'POST', data })
export const updateGoods = (id, data) => request({ url: '/goods/' + id, method: 'PUT', data })
export const setGoodsStatus = (id, status, reason) => request({ url: '/goods/' + id + '/status', method: 'PUT', data: { status, reason } })
export const deleteGoods = id => request({ url: '/goods/' + id, method: 'DELETE' })
export const toggleFavorite = id => request({ url: '/goods/' + id + '/favorite', method: 'POST' })
export const getMyGoods = () => request({ url: '/goods/my' })
export const getMyFavorites = () => request({ url: '/goods/favorites' })
