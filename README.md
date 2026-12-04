# Challenge TCIT - Posts

Aplicación web para crear, listar, filtrar y eliminar *posts* (nombre + descripción). La tabla muestra 5 posts por página; el filtro y la paginación funcionan en el navegador, sobre la lista completa que entrega la API en una sola llamada.

- **Backend:** API REST en Node.js + Express 5, escrita en TypeScript, con arquitectura MVC y documentación Swagger.
- **Frontend:** React 19 + Redux Toolkit, con estructura por *features* y componentes Material Design 3 (`@material/web`).
- **Base de datos:** PostgreSQL 18 en Docker Compose.
- **Pruebas:** Vitest (unitarias e integración) y Playwright (end-to-end).

---

## Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| [Node.js](https://nodejs.org) | **22.18 o superior** | Ejecuta el backend (Node corre TypeScript directamente) y el frontend |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | cualquiera reciente | Levanta la base de datos PostgreSQL |

Comprobar versiones:
```
node -v
docker -v
```

---

## Cómo ejecutar el proyecto

Se necesitan **tres terminales**, una para cada parte, todas abiertas en la carpeta del proyecto.

### 1. Base de datos

```
docker compose up -d
```

Levanta PostgreSQL 18 en el puerto **55432**, con la base de datos `challenge` (usuario `postgres`, contraseña `postgres`). La tabla `posts` se crea sola cuando arranca la API.

### 2. API (backend)

```
cd backend
npm install
cp .env.example .env
npm run db:seed
npm start
```

- El comando para copiar `.env.example` como `.env` depende de la terminal:

  | Terminal | Comando |
  |---|---|
  | **cmd** (Símbolo del sistema) | `copy .env.example .env` |
  | PowerShell, Git Bash, macOS, Linux | `cp .env.example .env` |

- El archivo `.env` ya apunta a la base de datos de Docker. No hace falta editarlo. Sin él, la API y el seed se detienen con el mensaje `DATABASE_URL is not set`.
- `npm run db:seed` es **opcional**: carga 10 posts de ejemplo. Solo carga datos si la tabla está vacía, así que no duplica posts. Para empezar de cero: `docker compose down -v`, `docker compose up -d` y volver a ejecutarlo.
- Cuando aparece `API on http://localhost:3001`, la API está lista.

### 3. Frontend

```
cd frontend
npm install
npm run dev
```

Abrir **http://localhost:5173** en el navegador.

### Direcciones útiles

| Qué | URL |
|---|---|
| Aplicación | http://localhost:5173 |
| Documentación de la API (Swagger) | http://localhost:5173/api/docs (o http://localhost:3001/api/docs) |
| Especificación OpenAPI en JSON | http://localhost:3001/api/docs.json |

### Retardo simulado (solo desarrollo)

En desarrollo, el frontend espera **1 segundo** antes de cada llamada a la API, para que se vean bien los estados de carga ("Cargando…" y los spinners al crear y eliminar).

- Para cambiarlo, editar `VITE_FAKE_DELAY_MS` en `frontend/.env.development` (en milisegundos; `0` lo desactiva).
- La versión de producción (`npm run build`) y las pruebas no tienen retardo.

### Detener todo

- API y frontend: `Ctrl + C` en sus terminales.
- Base de datos: `docker compose down`.
  - Los datos se conservan para la próxima vez.
  - Para borrarlos también: `docker compose down -v`.

### Conectarse a la base de datos (HeidiSQL, DBeaver, etc.)

| Campo | Valor |
|---|---|
| Tipo | PostgreSQL |
| Host | `127.0.0.1` |
| Puerto | `55432` |
| Usuario / Contraseña | `postgres` / `postgres` |
| Base de datos | `challenge` |

---

## Pruebas

Las pruebas de integración y end-to-end necesitan la base de datos encendida (`docker compose up -d`). Usan una base de datos aparte, `challenge_test`, que se crea sola, así que **nunca tocan los datos de `challenge`**.

**Una sola vez**, instalar el navegador que usan las pruebas del frontend y las end-to-end:
```
npm install
npx playwright install chromium
```
(desde la carpeta raíz del proyecto)

| Nivel | Carpeta | Comando | Qué prueba |
|---|---|---|---|
| Unitarias | `backend` | `npm run test:unit` | Controladores, validaciones y respuestas de error (sin base de datos) |
| Integración | `backend` | `npm run test:int` | La API contra PostgreSQL real, la protección contra inyección SQL y la documentación Swagger |
| Unitarias + integración | `frontend` | `npm test` | El estado Redux (en Node) y la aplicación completa en Chromium con la API simulada: botones, toasts, página de error, tabla |
| End-to-end | raíz | `npm run test:e2e` | Navegador real contra API y base de datos reales, incluida la vista de celular |

- En `backend`, `npm test` ejecuta las unitarias y las de integración juntas.
- Las end-to-end levantan su propia API (puerto 3101) y su propio frontend (puerto 5174), así que pueden correr con la aplicación abierta.

### Verificar tipos (TypeScript)

| Carpeta | Comando |
|---|---|
| `backend` | `npm run typecheck` |
| raíz (pruebas end-to-end) | `npm run typecheck` |
| `frontend` | `npm run build` (verifica tipos y genera la versión de producción) |

---

## Estructura del proyecto

```
challenge/
  docker-compose.yml          # Base de datos PostgreSQL
  playwright.config.ts        # Configuración de las pruebas end-to-end
  e2e/                        # Pruebas end-to-end
  backend/                    # API (MVC)
  frontend/                   # Aplicación React
```

### Backend: MVC

En una API JSON, la "vista" es la respuesta JSON. Las capas son **rutas → controladores → modelos**.

```
backend/src/
  server.ts                       # Punto de entrada: crea la tabla y levanta el servidor
  app.ts                          # Arma la app Express: rutas, Swagger y manejo de errores
  config/db.ts                    # Conexión a PostgreSQL y creación de la tabla
  config/seed.ts                  # Datos de ejemplo (npm run db:seed)
  models/post.model.ts            # Consultas SQL (el SQL vive solo aquí)
  controllers/post.controller.ts  # Valida la entrada y decide el código de respuesta
  routes/post.routes.ts           # Asocia cada URL con su controlador
  middleware/errorHandler.ts      # Respuestas JSON para 404 y errores
  types/api.ts                    # Tipos de peticiones y respuestas de la API
  docs/openapi.ts                 # Especificación OpenAPI que muestra Swagger
```

Para agregar un recurso nuevo: crear un modelo, un controlador y un archivo de rutas, y montar las rutas en `app.ts`.

### Frontend: por *features*

Cada funcionalidad agrupa su estado, sus llamadas a la API y sus componentes.

```
frontend/src/
  main.tsx              # Punto de entrada
  app/                  # Store de Redux, hooks tipados, layout (App) y estilos
  shared/api/           # Cliente HTTP usado por todas las features
  shared/ui/            # Material Design 3: componentes, tipos JSX, íconos
  features/posts/       # Tipos, llamadas a la API, estado (slice), componentes e index.ts
```

Para agregar una funcionalidad nueva: crear `features/<nombre>/` y registrar su *slice* en `app/store.ts`. Las features se importan solo a través de su `index.ts` y no se importan entre sí.

---

## API

| Método | Ruta | Devuelve |
|---|---|---|
| GET | `/api/posts` | Todos los posts, del más antiguo al más nuevo |
| POST | `/api/posts` | El post creado, con código 201 (cuerpo: `{ "name": "...", "description": "..." }`) |
| DELETE | `/api/posts/:id` | El post eliminado (404 si no existe) |

Los errores siempre vuelven en JSON con la forma `{ "error": "mensaje" }`:
- 400 si faltan datos o el JSON es inválido
- 404 si el post o la ruta no existen
- 500 ante un error interno, por ejemplo si la base de datos está caída

La documentación interactiva está en http://localhost:5173/api/docs.
