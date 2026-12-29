import { api } from './client'

export const crmApi = {
  profileLogin: (body: unknown) => api.post('/profile-login', body),
  me: () => api.get('/me'),
  routes: (params?: Record<string, string | number>) => api.get('/routes', { params }),
  createRoute: (body: unknown) => api.post('/routes', body),
  shops: (params?: Record<string, string | number>) => api.get('/shops', { params }),
  products: (params?: Record<string, string | number>) => api.get('/products', { params }),
  profileStock: (params?: Record<string, string | number>) => api.get('/profile-stock', { params }),
  stockLedger: (params?: Record<string, string | number>) => api.get('/stock-ledger', { params }),
  settlementSummary: (params?: Record<string, string | number>) => api.get('/settlement-summary', { params }),
  dashboardSummary: () => api.get('/dashboard-summary'),
  createUser: (body: unknown) => api.post('/create-user', body),
  updateUser: (id: string, body: unknown) => api.patch(`/users/${id}`, body),
  createShop: (body: unknown) => api.post('/shops', body),
  updateShop: (id: string, body: unknown) => api.patch(`/shops/${id}`, body),
  createProduct: (body: unknown) => api.post('/products', body),
  updateProduct: (id: string, body: unknown) => api.patch(`/products/${id}`, body),
  issueStock: (body: unknown) => api.post('/issue-stock', body),
  submitVisit: (body: unknown) => api.post('/submit-visit', body),
  approveVisit: (body: unknown) => api.post('/approve-visit', body),
  rejectVisit: (body: unknown) => api.post('/reject-visit', body),
  recordPayment: (body: unknown) => api.post('/record-payment', body),
  verifyUpi: (body: unknown) => api.post('/verify-upi', body),
  settleProfileDay: (body: unknown) => api.post('/settle-profile-day', body),
}

