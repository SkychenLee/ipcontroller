import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
})

api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const checkAuth = async () => {
  const response = await api.get('/auth/me')
  return response.data
}

export const login = async (username, password) => {
  const response = await api.post('/auth/login', { username, password })
  return response.data
}

export const logout = async () => {
  const response = await api.post('/auth/logout')
  return response.data
}

export const register = async (username, password) => {
  const response = await api.post('/auth/register', { username, password })
  return response.data
}

export const getConnections = async () => {
  const response = await api.get('/connections')
  return response.data
}

export const createConnection = async (connectionData) => {
  const response = await api.post('/connections', connectionData)
  return response.data
}

export const updateConnection = async (id, connectionData) => {
  const response = await api.put(`/connections/${id}`, connectionData)
  return response.data
}

export const deleteConnection = async (id) => {
  const response = await api.delete(`/connections/${id}`)
  return response.data
}

export const testConnection = async (connectionData) => {
  const response = await api.post('/connections/test', connectionData)
  return response.data
}

export const testSavedConnection = async (id) => {
  const response = await api.post(`/connections/${id}/test`)
  return response.data
}

export const getSessionLogs = async (limit = 100) => {
  const response = await api.get(`/logs?limit=${limit}`)
  return response.data
}

export const getSessionLogDetail = async (id) => {
  const response = await api.get(`/logs/${id}`)
  return response.data
}