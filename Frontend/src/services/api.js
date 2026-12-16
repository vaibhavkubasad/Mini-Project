/**
 * api.js - Centralized API Service for Prabhat Creations GMS
 * Connects frontend to backend endpoints with automatic JWT token attachment and error handling.
 */

const API_BASE = '/api';

function getAuthHeader() {
  const token = localStorage.getItem('gms_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...options.headers,
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const errorMessage =
        data?.message ||
        data?.error?.message ||
        (typeof data?.error === 'string' ? data.error : null) ||
        `Request failed with status ${res.status}`;
      const error = new Error(errorMessage);
      error.status = res.status;
      error.details = data?.error?.details || data?.details || null;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === 'TypeError' && err.message.includes('fetch')) {
      throw new Error('Unable to reach backend server. Please make sure the backend is running on port 5000.');
    }
    throw err;
  }
}

export const api = {
  // Auth & User Management
  auth: {
    checkStatus: () => request('/auth/status'),
    setupInitial: (userData) => request('/auth/setup', { method: 'POST', body: JSON.stringify(userData) }),
    login: (username, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
    getProfile: () => request('/auth/me'),
    listUsers: () => request('/auth/users'),
    createUser: (userData) => request('/auth/users', { method: 'POST', body: JSON.stringify(userData) }),
    updateUser: (id, userData) => request(`/auth/users/${id}`, { method: 'PATCH', body: JSON.stringify(userData) }),
    deleteUser: (id) => request(`/auth/users/${id}`, { method: 'DELETE' }),
  },

  // Suppliers
  suppliers: {
    list: () => request('/suppliers'),
    getById: (id) => request(`/suppliers/${id}`),
    create: (supplierData) => request('/suppliers', { method: 'POST', body: JSON.stringify(supplierData) }),
  },

  // Raw Materials & Stock Summary
  rawMaterials: {
    list: () => request('/raw-materials'),
    getStockSummary: () => request('/raw-materials/stock'),
    create: (materialData) => request('/raw-materials', { method: 'POST', body: JSON.stringify(materialData) }),
    delete: (id) => request(`/raw-materials/${id}`, { method: 'DELETE' }),
  },

  // Products
  products: {
    list: () => request('/products'),
    getById: (id) => request(`/products/${id}`),
    create: (productData) => request('/products', { method: 'POST', body: JSON.stringify(productData) }),
    delete: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  },

  // Material Orders (Procurement)
  materialOrders: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/material-orders${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/material-orders/${id}`),
    create: (orderData) => request('/material-orders', { method: 'POST', body: JSON.stringify(orderData) }),
    updateStatus: (id, status) => request(`/material-orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    recordReceipt: (id, receiptData) => request(`/material-orders/${id}/receipts`, { method: 'POST', body: JSON.stringify(receiptData) }),
    verify: (id) => request(`/material-orders/${id}/verify`, { method: 'POST' }),
  },

  // Production Plans
  productionPlans: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/production-plans${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/production-plans/${id}`),
    create: (planData) => request('/production-plans', { method: 'POST', body: JSON.stringify(planData) }),
    confirmCompletion: (id) => request(`/production-plans/${id}/confirm-completion`, { method: 'PATCH' }),
    delete: (id) => request(`/production-plans/${id}`, { method: 'DELETE' }),
  },

  // Sales Manager & Wholesale Dispatch
  sales: {
    listApprovedBatches: () => request('/sales/approved-batches'),
    getApprovedBatchById: (batchId) => request(`/sales/approved-batches/${batchId}`),
    approveBatchForSales: (batchId, data = {}) =>
      request(`/sales/approved-batches/${batchId}`, { method: 'POST', body: JSON.stringify(data) }),
    listDispatches: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/sales/dispatches${query ? `?${query}` : ''}`);
    },
    createDispatch: (dispatchData) =>
      request('/sales/dispatches', { method: 'POST', body: JSON.stringify(dispatchData) }),
    updateDispatchStatus: (id, status) =>
      request(`/sales/dispatches/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  },

  // Batches (Floor Production)
  batches: {
    list: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/batches${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/batches/${id}`),
    create: (batchData) => request('/batches', { method: 'POST', body: JSON.stringify(batchData) }),
    updateStageStatus: (batchId, stageId, status) =>
      request(`/batches/${batchId}/stages/${stageId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    recordDailyProgress: (batchId, stageId, progressData) =>
      request(`/batches/${batchId}/stages/${stageId}/progress`, { method: 'POST', body: JSON.stringify(progressData) }),
  },

  // Stage Queues & Allocation
  stages: {
    getQueue: (stageName) => request(`/stages/${stageName}/queue`),
    offerNextBatch: (stageName) => request(`/stages/${stageName}/next-batch`, { method: 'POST' }),
  },

  // Quality Control & Rework
  qc: {
    getPendingBatches: () => request('/qc/pending-batches'),
    listInspections: () => request('/qc/inspections'),
    submitInspection: (data) => request('/qc/inspections', { method: 'POST', body: JSON.stringify(data) }),
    listReworks: () => request('/qc/reworks'),
    updateReworkStatus: (id, status, remarks) =>
      request(`/qc/reworks/${id}`, { method: 'PATCH', body: JSON.stringify({ status, remarks }) }),
  },
};
