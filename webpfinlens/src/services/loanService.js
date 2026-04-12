import api from './api';

export async function getLoans() {
  const { data } = await api.get('/loans');
  return data;
}

export async function createLoan(payload) {
  const { data } = await api.post('/loans', payload);
  return data;
}
