import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

export const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for debugging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Health
export const getHealth = () => api.get('/');
export const getHealthStatus = () => api.get('/health');

// Models
export const getModels = (activeOnly = true) => 
  api.get('/models', { params: { active_only: activeOnly } });
export const createModel = (data) => api.post('/models', data);
export const updateModel = (id, data) => api.patch(`/models/${id}`, data);
export const deleteModel = (id) => api.delete(`/models/${id}`);
export const seedModels = () => api.post('/seed/models');

// Datasets
export const getDatasets = () => api.get('/datasets');
export const createDataset = (data) => api.post('/datasets', data);
export const getDataset = (id, includeEntries = false) => 
  api.get(`/datasets/${id}`, { params: { include_entries: includeEntries } });
export const deleteDataset = (id) => api.delete(`/datasets/${id}`);
export const uploadDatasetCSV = (id, file, options = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  if (options.prompt_column) formData.append('prompt_column', options.prompt_column);
  if (options.expected_column) formData.append('expected_column', options.expected_column);
  if (options.context_column) formData.append('context_column', options.context_column);
  return api.post(`/datasets/${id}/upload/csv`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const uploadDatasetJSONL = (id, file, options = {}) => {
  const formData = new FormData();
  formData.append('file', file);
  if (options.prompt_key) formData.append('prompt_key', options.prompt_key);
  if (options.expected_key) formData.append('expected_key', options.expected_key);
  if (options.context_key) formData.append('context_key', options.context_key);
  return api.post(`/datasets/${id}/upload/jsonl`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const getDatasetEntries = (id, limit = 100, offset = 0) =>
  api.get(`/datasets/${id}/entries`, { params: { limit, offset } });
export const addDatasetEntries = (id, entries) =>
  api.post(`/datasets/${id}/entries`, entries);

// Experiments
export const getExperiments = (status = null, limit = 50) =>
  api.get('/experiments', { params: { status, limit } });
export const createExperiment = (data) => api.post('/experiments', data);
export const getExperiment = (id) => api.get(`/experiments/${id}`);
export const getExperimentResults = (id, modelId = null, limit = 100) =>
  api.get(`/experiments/${id}/results`, { params: { model_id: modelId, limit } });
export const deleteExperiment = (id) => api.delete(`/experiments/${id}`);
export const compareExperiments = (id, otherId) =>
  api.post(`/experiments/${id}/compare/${otherId}`);

// Run
export const runEvaluation = (data) => api.post('/run', data);
export const runEvaluationSync = (data) => api.post('/run/sync', data);

// Judge
export const judgeResponse = (data) => api.post('/judge', data);
export const judgeBatch = (data) => api.post('/judge/batch', data);

// Leaderboard
export const getLeaderboard = (experimentId = null, limit = 20) =>
  api.get('/leaderboard', { params: { experiment_id: experimentId, limit } });

// Metrics
export const getMetrics = (period = 'all') =>
  api.get('/metrics', { params: { period } });
export const getCostBreakdown = (period = 'month') =>
  api.get('/metrics/cost', { params: { period } });
export const getLatencyBreakdown = (period = 'month') =>
  api.get('/metrics/latency', { params: { period } });

export default api;
