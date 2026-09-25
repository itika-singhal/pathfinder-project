const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  createLearner: (name) => request('/learner', { method: 'POST', body: JSON.stringify({ name }) }),
  sendMessage: (learnerId, message) => request('/chat', { method: 'POST', body: JSON.stringify({ learnerId, message }) }),
  getRoadmap: (learnerId) => request(`/roadmap/${learnerId}`),
  getDashboard: (learnerId) => request(`/dashboard/${learnerId}`),
  updateProgress: (learnerId, courseId, status) => request('/progress', { method: 'POST', body: JSON.stringify({ learnerId, courseId, status }) }),
  getChatHistory: (learnerId) => request(`/chat-history/${learnerId}`),
};
