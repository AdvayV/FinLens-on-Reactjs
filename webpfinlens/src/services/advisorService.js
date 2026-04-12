import api from './api';

export async function askAdvisor(payload) {
  const { data } = await api.post('/advisor', payload);
  return data;
}
