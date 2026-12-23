import { api } from './api.js';

export async function getJobs({ page = 1, limit = 10, search = '', sortBy = 'title' } = {}) {
  const { data } = await api.get('/jobs', {
    params: { page, limit, search, sortBy },
  });

  return {
    jobs: data.jobs,
    page: data.pagination.page,
    total: data.pagination.total,
    pages: data.pagination.pages,
  };
}

export async function getAdminJobs({ page = 1, limit = 100, search = '', sortBy = 'createdAt', status = 'all' } = {}) {
  const { data } = await api.get('/jobs/admin', {
    params: { page, limit, search, sortBy, status },
  });

  return {
    jobs: data.jobs,
    page: data.pagination.page,
    total: data.pagination.total,
    pages: data.pagination.pages,
  };
}

export async function createJob(payload) {
  const { data } = await api.post('/jobs', payload);
  return data.job;
}

export async function updateJob(jobId, payload) {
  const { data } = await api.patch(`/jobs/${jobId}`, payload);
  return data.job;
}

export async function deactivateJob(jobId) {
  await api.delete(`/jobs/${jobId}`);
}
