import axios from 'axios'

const BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000'

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 8000,
  headers: { 'Content-Type': 'application/json' }
})

// Response interceptor for error handling
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.message || 'Server error. Please try again.'
    return Promise.reject(new Error(message))
  }
)

export default api
