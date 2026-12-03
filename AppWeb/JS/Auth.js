import { apiFetch, guardarSesion, obtenerToken } from './api.js';

if (obtenerToken()) {
  window.location.href = 'Perfil.html';
}

const tabLogin = document.getElementById('tab-login');
const tabRegistro = document.getElementById('tab-registro');
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const alerta = document.getElementById('alerta');
const eyebrow = document.getElementById('auth-eyebrow');
const titulo = document.getElementById('auth-titulo');
const subtitulo = document.getElementById('auth-subtitulo');

function mostrarAlerta(mensaje, tipo = 'error') {
  alerta.textContent = mensaje;
  alerta.className = `alerta alerta-${tipo}`;
  alerta.hidden = false;
}

function ocultarAlerta() {
  alerta.hidden = true;
}

function cambiarModo(modo) {
  ocultarAlerta();
  const esRegistro = modo === 'registro';

  tabLogin.classList.toggle('active', !esRegistro);
  tabRegistro.classList.toggle('active', esRegistro);
  tabLogin.setAttribute('aria-selected', String(!esRegistro));
  tabRegistro.setAttribute('aria-selected', String(esRegistro));

  formLogin.hidden = esRegistro;
  formRegistro.hidden = !esRegistro;

  if (esRegistro) {
    eyebrow.textContent = 'GAMESSTORM · REGISTRO';
    titulo.textContent = 'Crear una cuenta';
    subtitulo.textContent = 'Regístrate para guardar tus direcciones y seguir tus compras.';
  } else {
    eyebrow.textContent = 'GAMESSTORM · MI CUENTA';
    titulo.textContent = 'Iniciar sesión';
    subtitulo.textContent = 'Accede para ver tus datos, direcciones guardadas y pedidos.';
  }
}

tabLogin.addEventListener('click', () => cambiarModo('login'));
tabRegistro.addEventListener('click', () => cambiarModo('registro'));

// Permite abrir directo en registro usando Auth.html?modo=registro
const params = new URLSearchParams(window.location.search);
if (params.get('modo') === 'registro') {
  cambiarModo('registro');
}

// --- INICIO DE SESIÓN ---
formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarAlerta();

  const btn = formLogin.querySelector('button[type="submit"]');
  const correo = document.getElementById('login-correo').value.trim();
  const password = document.getElementById('login-password').value;

  btn.disabled = true;
  btn.textContent = 'Ingresando...';

  try {
    const data = await apiFetch('/auth/clientes/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password }),
    });

    guardarSesion(data.token, data.cliente || data.usuario || null);
    mostrarAlerta('Sesión iniciada correctamente. Redirigiendo...', 'exito');

    setTimeout(() => {
      window.location.href = 'Perfil.html';
    }, 500);
  } catch (error) {
    mostrarAlerta(error.message);
    btn.disabled = false;
    btn.textContent = 'Iniciar sesión →';
  }
});

// --- REGISTRO DE CLIENTE ---
formRegistro.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarAlerta();

  const btn = formRegistro.querySelector('button[type="submit"]');
  const nombre = document.getElementById('reg-nombre').value.trim();
  const apellidos = document.getElementById('reg-apellidos').value.trim();
  const correo = document.getElementById('reg-correo').value.trim();
  const password = document.getElementById('reg-password').value;
  const confirmar = document.getElementById('reg-confirmar').value;

  if (password.length < 6) {
    mostrarAlerta('La contraseña debe tener al menos 6 caracteres');
    return;
  }

  if (password !== confirmar) {
    mostrarAlerta('Las contraseñas no coinciden');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Creando cuenta...';

  try {
    const data = await apiFetch('/auth/clientes/registro', {
      method: 'POST',
      body: JSON.stringify({ nombre, apellidos, correo, password }),
    });

    if (data.token) {
      guardarSesion(data.token, data.cliente || null);
      mostrarAlerta('Cuenta creada. Redirigiendo a tu perfil...', 'exito');
      setTimeout(() => {
        window.location.href = 'Perfil.html';
      }, 600);
    } else {
      mostrarAlerta('Cuenta creada con éxito. Ahora inicia sesión.', 'exito');
      formRegistro.reset();
      btn.disabled = false;
      btn.textContent = 'Crear cuenta →';
      setTimeout(() => cambiarModo('login'), 900);
    }
  } catch (error) {
    mostrarAlerta(error.message);
    btn.disabled = false;
    btn.textContent = 'Crear cuenta →';
  }
});