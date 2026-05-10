import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach JWT token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Error interceptor
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      localStorage.removeItem('authUser')
      window.location.reload()
    }
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  },
)

export const api = {
  // Devices
  getDevices: () => client.get('/devices'),
  getDevice: (id: string) => client.get(`/devices/${id}`),
  createDevice: (data: any) => client.post('/devices', data),
  updateDevice: (id: string, data: any) => client.put(`/devices/${id}`, data),
  deleteDevice: (id: string) => client.delete(`/devices/${id}`),

  // Scenes
  getScenes: () => client.get('/scenes'),
  getScene: (id: string) => client.get(`/scenes/${id}`),
  createScene: (data: any) => client.post('/scenes', data),
  executeScene: (id: string) => client.post(`/scenes/${id}/execute`),
  deleteScene: (id: string) => client.delete(`/scenes/${id}`),

  // System
  getHealth: () => client.get('/health'),
  getStats: () => client.get('/stats'),
}

export default client
