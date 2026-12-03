const API_URL = 'http://localhost:3000/api';

/** Guarda el token y los datos públicos que devolvió el login. */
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

/** Elimina la sesión local y regresa al formulario de acceso. */
export function cerrarSesion() {
  localStorage.removeItem('gs_token');
  localStorage.removeItem('gs_cliente');
  window.location.href = 'Auth.html';
}

/** Envía solicitudes JSON y adjunta el token cuando hay una sesión activa. */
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
    const error = new Error(data.mensaje || `Error ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

/** Carga productos y categorías para construir el catálogo desde la BD. */
export async function cargarDatosCatalogo() {
  const [productos, categorias] = await Promise.all([
    apiFetch('/productos'),
    apiFetch('/catalogos/categorias'),
  ]);

  return { productos, categorias };
}