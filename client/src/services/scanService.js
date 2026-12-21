import { api } from './api.js';

export async function uploadResumeScan(file, jobRoleId) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);
  const { data } = await api.post('/scans', formData);
  return data.scan;
}

export async function getMyScans() {
  const { data } = await api.get('/scans/my');
  return data.scans;
}

export async function getStudentScans() {
  return getMyScans();
}

export async function analyzeResume({ jobRoleId, resumeText }) {
  const { data } = await api.post('/scans/text', { jobRoleId, resumeText });
  return data.scan;
}

export async function getBatchAnalytics() {
  const { data } = await api.get('/analytics/batch');
  return data;
}
