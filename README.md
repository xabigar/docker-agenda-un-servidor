# Agenda con Docker: un solo servidor (opción A)

Una aplicación mínima (una agenda de eventos con imagen) en **dos contenedores**:

| Servicio | Qué es | Puerto en tu ordenador |
| --- | --- | --- |
| `app` | Express: sirve la API, las imágenes **y el front-end** | `3000` |
| `database` | MongoDB, con los datos en el volumen `mongo-data` | `27017` |

Todo está en un solo origen, `http://localhost:3000`: el front-end usa rutas relativas (`/api/eventos`)
y no hace falta CORS. Si preferís que el front-end tenga su propio servidor y su puerto (opción B),
usad la plantilla [docker-compose-agenda](https://github.com/xabigar/docker-compose-agenda).

Solo necesitas Docker. No hace falta instalar Node ni MongoDB.

```
├── Dockerfile           en la raíz: así puede copiar backend/ y frontend/
├── docker-compose.yml
├── .dockerignore
├── frontend/            HTML, CSS y JS sin frameworks
├── backend/             Express + Mongoose + multer
│   ├── server.js · db.js · models/Evento.js
│   └── public/images/   imágenes por defecto (y las que se suben)
└── database/            lo que prepara los datos, nunca la aplicación
    ├── init/            scripts que MongoDB ejecuta la primera vez + eventos.json
    └── seed.js          carga manual desde tu ordenador
```

## Arrancar

```bash
docker compose up --build
```

Abre <http://localhost:3000>, añade eventos (con imagen, si quieres) y recarga la página.

## Las piezas que hay que entender

### 1. El Dockerfile, en la raíz

```dockerfile
FROM node:22-alpine
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY frontend/ ../frontend/
CMD ["node", "server.js"]
```

Docker solo puede copiar lo que está dentro de la carpeta desde la que construye (el **contexto**).
Con el Dockerfile en la raíz y `build: .` en el compose, ve `backend/` y `frontend/`. Si estuviera dentro
de `backend/`, `COPY ../frontend` fallaría: Docker no puede salir de esa carpeta.

Dentro de la imagen quedan las mismas carpetas que en tu proyecto (`/app/backend` y `/app/frontend`), así que
`express.static('../frontend')` funciona igual con Docker y sin él.

### 2. Ficheros subidos: otro volumen

Las imágenes que se suben se guardan en `/app/backend/public/images`. El volumen `imagenes` hace que no se
pierdan al recrear el contenedor (por ejemplo, con cada `--build`). La primera vez, Docker lo rellena con las
imágenes que ya trae la imagen.

### 3. Cargar los datos iniciales: dos caminos

**Automático.** `database/init/` se monta en `/docker-entrypoint-initdb.d`: MongoDB ejecuta sus scripts la primera
vez, cuando su volumen está vacío, y carga `eventos.json`. Verás `Cargados 3 eventos` en `docker compose logs database`.

**Manual, desde tu ordenador**, con el modelo de Mongoose del back-end y el puerto publicado `27017`.
Se puede ejecutar las veces que quieras: no duplica.

```bash
npm install --prefix backend
node database/seed.js
```

## Mirar por dentro

```bash
docker compose ps
docker compose logs -f app
docker compose exec database mongosh agenda --eval "db.eventos.find()"
```

## Parar

```bash
docker compose down      # borra los contenedores; datos e imágenes se conservan
docker compose down -v   # borra también los volúmenes: vuelve todo al estado inicial
```

Si cambias el código, `docker compose up --build`.

## Sin Docker

Con MongoDB en `localhost:27017`: copia `backend/.env.example` como `backend/.env` y, desde `backend/`,
`npm install` y `npm run dev`.

## Si algo falla

| Mensaje | Qué pasa | Solución |
| --- | --- | --- |
| `port is already allocated` | Ya usas el 3000 o el 27017 | Para lo que lo use, o cambia el número de la izquierda en `ports` |
| La página carga pero no hay eventos | El volumen ya existía: el init no se repite | `docker compose down -v` o `node database/seed.js` |
| `COPY failed: … not found` | El Dockerfile no está en la raíz o falta `build: .` | Revisa dónde está el Dockerfile |
| Cambias el código y no se nota | Se reutiliza la imagen anterior | `docker compose up --build` |
