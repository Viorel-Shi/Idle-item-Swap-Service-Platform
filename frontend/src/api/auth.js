import request from './request'

export const login = data => request({ url: '/auth/login', method: 'POST', data, auth: false })
export const register = data => request({ url: '/auth/register', method: 'POST', data, auth: false })
export const getMe = () => request({ url: '/auth/me' })
