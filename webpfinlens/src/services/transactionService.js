import api from './api';

export async function getTransactions() {
  const { data } = await api.get('/transactions');
  return data;
}

export async function createTransaction(payload) {
  const { data } = await api.post('/transactions', payload);
  return data;
}

export async function deleteTransaction(id) {
  const { data } = await api.delete(`/transactions/${id}`);
  return data;
}

export async function uploadTransactions(csvContent) {
  const { data } = await api.post('/transactions/upload', { csvContent });
  return data;
}
