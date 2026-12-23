import { api } from './api.js';

function createFormData(data) {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (key === 'resumeFile') {
      if (value) formData.append('resume', value);
      return;
    }

    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  return formData;
}

export const applicationService = {
  async getAll(params = {}) {
    const response = await api.get('/applications', { params });
    return response.data;
  },

  async create(data) {
    const response = await api.post(
      '/applications',
      createFormData(data),
    );
    return response.data;
  },

  async update(id, data) {
    const response = await api.patch(
      `/applications/${id}`,
      createFormData(data),
    );
    return response.data;
  },

  async downloadResume(id) {
    const response = await api.get(
      `/applications/${id}/resume`,
      { responseType: 'blob' },
    );
    return response.data;
  },

  async previewResume(id) {
    const response = await api.get(
      `/applications/${id}/resume`,
      {
        params: { preview: 'true' },
        responseType: 'blob',
      },
    );
    return response.data;
  },

  async remove(id) {
    const response = await api.delete(`/applications/${id}`);
    return response.data;
  },
};

