import { apiClient } from './client';

export const api = {
  // Auth
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  guestSession: () => apiClient.post('/auth/guest').then((r) => r.data),
  launchSession: (payload) => apiClient.post('/auth/launch', payload).then((r) => r.data),
  me: () => apiClient.get('/auth/me').then((r) => r.data),

  // Wallet
  getWallet: () => apiClient.get('/wallet').then((r) => r.data),
  getTransactions: (page = 0, size = 20) =>
    apiClient.get('/wallet/transactions', { params: { page, size } }).then((r) => r.data),

  // Game
  getState: () => apiClient.get('/game/baccarat/state').then((r) => r.data),
  getConfig: () => apiClient.get('/game/baccarat/config').then((r) => r.data),
  getRoundHistory: (page = 0, size = 20) =>
    apiClient.get('/game/baccarat/rounds/history', { params: { page, size } }).then((r) => r.data),
  getRoadmaps: () => apiClient.get('/game/baccarat/roadmap').then((r) => r.data),
  getMyBets: (params) => apiClient.get('/game/baccarat/my-bets', { params }).then((r) => r.data),
  placeBet: (payload) => apiClient.post('/game/baccarat/bets', payload).then((r) => r.data),
  cancelBet: (betId) => apiClient.post(`/game/baccarat/bets/${betId}/cancel`).then((r) => r.data),
  clearCurrentRound: () => apiClient.post('/game/baccarat/bets/clear-current-round').then((r) => r.data),
  rebetLastRound: () => apiClient.post('/game/baccarat/rebet-last-round').then((r) => r.data),

  // Admin
  adminDashboard: () => apiClient.get('/admin/dashboard').then((r) => r.data),
  adminRounds: (page = 0, size = 20) =>
    apiClient.get('/admin/rounds', { params: { page, size } }).then((r) => r.data),
  adminBets: (page = 0, size = 20) =>
    apiClient.get('/admin/bets', { params: { page, size } }).then((r) => r.data),
  adminUsers: (page = 0, size = 20) =>
    apiClient.get('/admin/users', { params: { page, size } }).then((r) => r.data),
  adminGetConfig: () => apiClient.get('/admin/config').then((r) => r.data),
  adminUpdateConfig: (payload) => apiClient.put('/admin/config', payload).then((r) => r.data),
  adminPause: () => apiClient.post('/admin/game/pause').then((r) => r.data),
  adminResume: () => apiClient.post('/admin/game/resume').then((r) => r.data),
  adminDemoCredit: (id, payload) =>
    apiClient.post(`/admin/users/${id}/demo-credit`, payload).then((r) => r.data),
  adminAuditLogs: (page = 0, size = 20) =>
    apiClient.get('/admin/audit-logs', { params: { page, size } }).then((r) => r.data),
};
