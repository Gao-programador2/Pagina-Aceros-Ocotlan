# Aceros Ocotlán — Editor del blog (interno)

Panel **interno** para redactar, editar y publicar las notas del blog de Aceros
Ocotlán. No se monta en el sitio público: vive aquí, separado, y su backend
comparte la misma base de datos MongoDB (`BlogAcerosDB` / colección `BlogDats`)
que consume el sitio público.

```
Público (internet)  ─ solo lee ─►┐
                                  │
Editor (interno)   ─ escribe ────►│  server/ (Express = intermediario) ─► MongoDB
  restringido por IP              │        + /uploads (imágenes)
                                  ┘
```

El navegador **nunca** habla con MongoDB directamente. Todo pasa por el backend
Express (`server/`), que es el intermediario.

## Modelo de seguridad

- **Lectura pública abierta**: `GET /api/posts` (solo publicados),
  `GET /api/posts/:idOrSlug` (solo publicados) y `GET /uploads/*`. Esto es lo
  que el sitio público necesita para mostrar el blog.
- **Escritura restringida por IP**: `GET /api/posts?all=1` (borradores),
  `POST/PUT/DELETE /api/posts` y `POST /api/uploads` solo responden a las IPs
  listadas en `ADMIN_IPS`. Cualquier otra IP recibe **403**.

En desarrollo se permite `localhost` automáticamente. En producción, si
`ADMIN_IPS` está vacío, **toda escritura queda bloqueada** por seguridad.

## Requisitos

- Node 20+ (probado con 24) y `pnpm`.
- MongoDB accesible (local o remoto) con la base `BlogAcerosDB`.

## Puesta en marcha (desarrollo)

```bash
# 1) Backend
cd server
cp .env.example .env      # ajusta MONGODB_URI si hace falta
pnpm install
pnpm dev                  # API en http://localhost:3001

# 2) Frontend (en otra terminal, desde la raíz del proyecto)
pnpm install
pnpm dev                  # editor en http://localhost:5174
```

El frontend en dev usa el proxy de Vite hacia `http://127.0.0.1:3001`, así que
no necesitas configurar `VITE_API_URL` en local.

## Despliegue

### Backend (en el VPS con IP pública)

1. `cd server && pnpm install --prod`
2. Configura `.env`:
   ```
   MONGODB_URI=mongodb://usuario:pass@host:27017/BlogAcerosDB
   PORT=3001
   NODE_ENV=production
   CORS_ORIGIN=https://acerosocotlan.com,https://editor.acerosocotlan.com
   ADMIN_IPS=187.190.10.20            # IP(s) fija(s) de la oficina, separadas por coma
   TRUST_PROXY=1                       # solo entero 1–5; nunca true
   PROXY_IPS=127.0.0.1                 # opcional; peer nginx (default localhost)
   ```
3. Arranca con un gestor de procesos (pm2, systemd): `node index.js`.

> **IMPORTANTE (proxy inverso):** si usas nginx, debe fijar la IP real del
> cliente para que la lista blanca funcione y no se pueda falsificar:
> ```nginx
> location /api/ {
>     proxy_pass http://127.0.0.1:3001;
>     proxy_set_header X-Forwarded-For $remote_addr;   # sobrescribe, no anexa
>     proxy_set_header Host $host;
> }
> ```
> y en el backend `TRUST_PROXY=1` (número de saltos, **nunca** `true`).
> Solo se confían cabeceras reenviadas si el peer TCP está en `PROXY_IPS`
> (por defecto `127.0.0.1`). Si alguien habla directo al Node, se usa la IP
> del socket y se ignoran `X-Forwarded-For`.

### Frontend del editor

- `pnpm build` genera `dist/`.
- Sírvelo **solo internamente** (subdominio no enlazado, restringido por IP en
  nginx, o dentro de la VPN). Define `VITE_API_URL` apuntando al backend.
- El `index.html` ya incluye `noindex, nofollow` para que no lo indexen.

### Sitio público

El sitio público (`Pagina-Aceros-Ocotlan`) apunta su `VITE_API_URL` a este mismo
backend para **leer** el blog. Como las rutas de escritura están cerradas por
IP, publicar solo funciona desde la red de la empresa.

## Variables de entorno

| Archivo         | Variable                | Para qué |
|-----------------|-------------------------|----------|
| `server/.env`   | `MONGODB_URI`           | Conexión a MongoDB |
| `server/.env`   | `PORT`                  | Puerto del backend (3001) |
| `server/.env`   | `CORS_ORIGIN`           | Orígenes permitidos (público + editor) |
| `server/.env`   | `ADMIN_IPS`             | IPs autorizadas a escribir |
| `server/.env`   | `TRUST_PROXY`           | Saltos de proxy (entero 1–5; no `true`) |
| `server/.env`   | `PROXY_IPS`             | IPs de nginx que pueden reenviar cliente |
| `server/.env`   | `NODE_ENV`              | `production` en el VPS |
| `.env` (raíz)   | `VITE_API_URL`          | URL del backend en producción |
| `.env` (raíz)   | `VITE_PUBLIC_BLOG_URL`  | Enlace al blog público (opcional) |
