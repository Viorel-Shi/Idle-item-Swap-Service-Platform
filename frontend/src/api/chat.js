import request from './request'

export const getConversations = () => request({ url: '/chat/conversations' })
export const getMessages = userId => request({ url: '/chat/messages/' + userId })
export const sendMessage = data => request({ url: '/chat/messages', method: 'POST', data })
export const markRead = userId => request({ url: '/chat/read/' + userId, method: 'POST' })
export const getUnreadTotal = () => request({ url: '/chat/unread-total' })
