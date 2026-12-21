import { api } from './api.js';

export async function startInterview(jobRoleId) {
  const { data } = await api.post('/interviews', { jobRoleId });
  return data;
}

export async function submitAnswer(sessionId, answer) {
  const { data } = await api.post(`/interviews/${sessionId}/answer`, { answer });
  return data;
}

export async function getMyInterviews() {
  const { data } = await api.get('/interviews/my');
  return data;
}

export async function getInterviewById(sessionId) {
  const { data } = await api.get(`/interviews/${sessionId}`);
  return data;
}
