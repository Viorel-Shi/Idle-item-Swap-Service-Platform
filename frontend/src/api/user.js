import request from './request'

export const getUserStats = () => request({ url: '/user/stats' })
export const updateProfile = data => request({ url: '/user/profile', method: 'PUT', data })
export const updatePassword = data => request({ url: '/user/password', method: 'PUT', data })
