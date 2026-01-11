import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as api from './client';

// Query keys
export const queryKeys = {
  health: ['health'],
  models: ['models'],
  datasets: ['datasets'],
  dataset: (id) => ['dataset', id],
  datasetEntries: (id) => ['datasetEntries', id],
  experiments: ['experiments'],
  experiment: (id) => ['experiment', id],
  experimentResults: (id) => ['experimentResults', id],
  leaderboard: ['leaderboard'],
  metrics: (period) => ['metrics', period],
  costBreakdown: (period) => ['costBreakdown', period],
  latencyBreakdown: (period) => ['latencyBreakdown', period],
};

// Health hooks
export const useHealth = () => useQuery({
  queryKey: queryKeys.health,
  queryFn: () => api.getHealth().then(res => res.data),
});

// Models hooks
export const useModels = (activeOnly = true) => useQuery({
  queryKey: [...queryKeys.models, activeOnly],
  queryFn: () => api.getModels(activeOnly).then(res => res.data),
});

export const useSeedModels = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.seedModels().then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.models }),
  });
};

export const useCreateModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.createModel(data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.models }),
  });
};

export const useUpdateModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => api.updateModel(id, data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.models }),
  });
};

export const useDeleteModel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteModel(id).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.models }),
  });
};

// Datasets hooks
export const useDatasets = () => useQuery({
  queryKey: queryKeys.datasets,
  queryFn: () => api.getDatasets().then(res => res.data),
});

export const useDataset = (id, includeEntries = false) => useQuery({
  queryKey: [...queryKeys.dataset(id), includeEntries],
  queryFn: () => api.getDataset(id, includeEntries).then(res => res.data),
  enabled: !!id,
});

export const useDatasetEntries = (id, limit = 100, offset = 0) => useQuery({
  queryKey: [...queryKeys.datasetEntries(id), limit, offset],
  queryFn: () => api.getDatasetEntries(id, limit, offset).then(res => res.data),
  enabled: !!id,
});

export const useCreateDataset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.createDataset(data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
};

export const useDeleteDataset = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteDataset(id).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
};

export const useUploadDatasetCSV = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, options }) => api.uploadDatasetCSV(id, file, options).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
};

export const useUploadDatasetJSONL = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, file, options }) => api.uploadDatasetJSONL(id, file, options).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.datasets }),
  });
};

// Experiments hooks
export const useExperiments = (status = null, limit = 50) => useQuery({
  queryKey: [...queryKeys.experiments, status, limit],
  queryFn: () => api.getExperiments(status, limit).then(res => res.data),
});

export const useExperiment = (id) => useQuery({
  queryKey: queryKeys.experiment(id),
  queryFn: () => api.getExperiment(id).then(res => res.data),
  enabled: !!id,
});

export const useExperimentResults = (id, modelId = null, limit = 100) => useQuery({
  queryKey: [...queryKeys.experimentResults(id), modelId, limit],
  queryFn: () => api.getExperimentResults(id, modelId, limit).then(res => res.data),
  enabled: !!id,
});

export const useCreateExperiment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.createExperiment(data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.experiments }),
  });
};

export const useDeleteExperiment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.deleteExperiment(id).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.experiments }),
  });
};

export const useCompareExperiments = () => useMutation({
  mutationFn: ({ id, otherId }) => api.compareExperiments(id, otherId).then(res => res.data),
});

// Run hooks
export const useRunEvaluation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.runEvaluation(data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.experiments }),
  });
};

export const useRunEvaluationSync = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => api.runEvaluationSync(data).then(res => res.data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.experiments }),
  });
};

// Judge hooks
export const useJudgeResponse = () => useMutation({
  mutationFn: (data) => api.judgeResponse(data).then(res => res.data),
});

export const useJudgeBatch = () => useMutation({
  mutationFn: (data) => api.judgeBatch(data).then(res => res.data),
});

// Leaderboard hooks
export const useLeaderboard = (experimentId = null, limit = 20) => useQuery({
  queryKey: [...queryKeys.leaderboard, experimentId, limit],
  queryFn: () => api.getLeaderboard(experimentId, limit).then(res => res.data),
});

// Metrics hooks
export const useMetrics = (period = 'all') => useQuery({
  queryKey: queryKeys.metrics(period),
  queryFn: () => api.getMetrics(period).then(res => res.data),
});

export const useCostBreakdown = (period = 'month') => useQuery({
  queryKey: queryKeys.costBreakdown(period),
  queryFn: () => api.getCostBreakdown(period).then(res => res.data),
});

export const useLatencyBreakdown = (period = 'month') => useQuery({
  queryKey: queryKeys.latencyBreakdown(period),
  queryFn: () => api.getLatencyBreakdown(period).then(res => res.data),
});
