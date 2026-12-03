const API_URL = 'http://localhost:3000/api';

export function guardarSesion(token, cliente = null) {
  localStorage.setItem('gs_token', token);
  if (cliente) {
    localStorage.setItem('gs_cliente', JSON.stringify(cliente));
  }
}

export function obtenerToken() {
  return localStorage.getItem('gs_token');
}

export function obtenerCliente() {
  const data = localStorage.getItem('gs_cliente');
  return data ? JSON.parse(data) : null;
}

export function cerrarSesion() {
  localStorage.removeItem('gs_token');
  localStorage.removeItem('gs_cliente');
  window.location.href = 'Auth.html';
}

export async function apiFetch(endpoint, options = {}) {
  const token = obtenerToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.mensaje || `Error ${response.status}`);
  }

  return data;
}