import request from './request'

export const getAdminStats = () => request({ url: '/admin/stats' })
export const getAdminGoods = params => request({ url: '/admin/goods', data: params })
export const setAdminGoodsStatus = (id, status, reason) => request({ url: '/admin/goods/' + id + '/status', method: 'PUT', data: { status, reason } })
