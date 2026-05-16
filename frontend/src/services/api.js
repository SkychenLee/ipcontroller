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

export const getFirewallStatus = async (connectionId) => {
  const response = await api.get(`/ip-management/${connectionId}/status`)
  return response.data
}

export const addIPRule = async (connectionId, ruleData) => {
  const response = await api.post(`/ip-management/${connectionId}/rules`, ruleData)
  return response.data
}

export const removeIPRule = async (connectionId, ruleData) => {
  const response = await api.delete(`/ip-management/${connectionId}/rules`, { data: ruleData })
  return response.data
}

export const bulkAddIPRules = async (connectionId, requestData) => {
  const response = await api.post(`/ip-management/${connectionId}/bulk`, requestData)
  return response.data
}

export const getSSHLogs = async (connectionId, lines = 100) => {
  const response = await api.get(`/ip-management/${connectionId}/logs?lines=${lines}`)
  return response.data
}

export const blockAllSSHExceptWhitelist = async (connectionId, whitelistIPs) => {
  const response = await api.post(`/ip-management/${connectionId}/whitelist-only`, whitelistIPs)
  return response.data
}

export const getAllServersWhitelistStatus = async () => {
  const response = await api.get('/whitelist/servers-status')
  return response.data
}

export const batchAddWhitelist = async (whitelistData) => {
  const response = await api.post('/whitelist/batch-add', whitelistData)
  return response.data
}

export const batchRemoveWhitelist = async (whitelistData) => {
  const response = await api.post('/whitelist/batch-remove', whitelistData)
  return response.data
}

export const enableWhitelistModeForServers = async (connectionIds, whitelistIPs) => {
  const response = await api.post('/whitelist/enable-whitelist-mode', whitelistIPs, {
    params: { connection_ids: connectionIds.join(',') }
  })
  return response.data
}