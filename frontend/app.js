// El back-end sirve esta página y la API desde el mismo origen: basta con rutas relativas.
const API = '/api/eventos';

const lista = document.querySelector('#lista');
const estado = document.querySelector('#estado');
const form = document.querySelector('#nuevo');

function pintar(evento) {
  const li = document.createElement('li');
  const img = document.createElement('img');
  img.src = evento.imagen;
  img.alt = '';
  const texto = document.createElement('span');
  texto.textContent = `${evento.fecha} · ${evento.titulo}`;
  li.append(img, texto);
  return li;
}

async function cargar() {
  try {
    const res = await fetch(API);
    const eventos = await res.json();
    lista.replaceChildren(...eventos.map(pintar));
    estado.textContent = eventos.length ? '' : 'Todavía no hay eventos.';
  } catch {
    estado.textContent = 'No se puede conectar con la API.';
  }
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const res = await fetch(API, { method: 'POST', body: new FormData(form) });
  if (!res.ok) {
    estado.textContent = (await res.json()).error;
    return;
  }
  form.reset();
  cargar();
});

cargar();
