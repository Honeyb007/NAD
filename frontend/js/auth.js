const API = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('nad_token');

const requireAuth = () => {
  const token = getToken();
  if (!token) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
};

const logout = () => {
  localStorage.removeItem('nad_token');
  localStorage.removeItem('nad_user');
  window.location.href = 'login.html';
};

const authHeaders = () => ({
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${getToken()}`
});