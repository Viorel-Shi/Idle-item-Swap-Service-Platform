import request from './request'

export const createOrder = data => request({ url: '/orders', method: 'POST', data })
export const getBoughtOrders = () => request({ url: '/orders/bought' })
export const getSoldOrders = () => request({ url: '/orders/sold' })
export const updateOrderStatus = (id, action) => request({ url: '/orders/' + id + '/status', method: 'PUT', data: { action } })
