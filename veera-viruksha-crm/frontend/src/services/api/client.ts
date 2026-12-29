import axios, { AxiosError } from 'axios'
import { getAccessToken } from '../auth-storage'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  },
})

api.interceptors.request.use((config) => {
  config.headers.apikey = import.meta.env.VITE_SUPABASE_ANON_KEY
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const apiError = error.response?.data?.error
    return Promise.reject({
      status: error.response?.status,
      code: apiError?.code ?? 'REQUEST_FAILED',
      message: apiError?.message ?? error.message,
    })
  },
)

