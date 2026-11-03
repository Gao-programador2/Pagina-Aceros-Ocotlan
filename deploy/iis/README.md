# Despliegue IIS + ARR (acerosocotlan.mx)

Sitio estático público con SSL. Los visitantes **no usan VPN**. El host IIS sí necesita VPN de red hacia `192.168.0.190` para que ARR reenvíe lecturas a la API en el puerto **8005**.

No hay app Node en el borde. El front llama same-origin (`/api/...`, `/uploads/...`) con `VITE_API_URL` vacío.

```
Visitante HTTPS
  → IIS (dist/ + web.config)
      → ARR GET /api/posts|bolsa|uploads + /uploads  →  192.168.0.190:8005  (vía VPN)
      → ARR /api/contacto|/api/transparencia         →  127.0.0.1:8000     (FastAPI local)
```

## Prerrequisitos

1. **IIS** con sitio `acerosocotlan.mx` / `www.acerosocotlan.mx` y binding **HTTPS** (certificado del dominio).
2. Extensiones:
   - [URL Rewrite 2.x](https://www.iis.net/downloads/microsoft/url-rewrite)
   - [Application Request Routing (ARR) 3.x](https://www.iis.net/downloads/microsoft/application-request-routing)
3. En IIS Manager → server → **Application Request Routing Cache** → Server Proxy Settings → **Enable proxy** = On.  
   (Opcional) desactivar “Reverse rewrite host in response headers” si no reescribes Location.
4. **VPN activa** en el host IIS hacia la red del `.190`.
5. API NSSM en el `.190` escuchando en `8005` (ver `webs2/API`).
6. **FastAPI** del sitio en el mismo host IIS: `127.0.0.1:8000` (contacto / transparencia).

### Prueba de red (antes de publicar)

En PowerShell **en el servidor IIS**:

```powershell
Invoke-RestMethod http://192.168.0.190:8005/api/health
Invoke-RestMethod http://192.168.0.190:8005/api/posts
Invoke-RestMethod http://192.168.0.190:8005/api/bolsa/vacantes
Invoke-RestMethod http://127.0.0.1:8000/health
```

Si falla el `.190`, ARR no podrá servir blog/bolsa. Mongo `27017` no debe abrirse a internet; solo `8005` desde la IP del túnel VPN.

## Build y publicación

```powershell
cd Pagina-Aceros-Ocotlan
# .env de producción: VITE_API_URL vacío (same-origin). Ver example.env.
pnpm build
```

1. Apunta la raíz física del site IIS a la carpeta `dist/` (o copia el contenido de `dist/`).
2. Copia [`web.config`](web.config) a esa misma raíz (junto a `index.html`).
3. Reinicia el site o ejecuta `iisreset` si cambiaste ARR a nivel servidor.

## Qué hace `web.config`

| Ruta pública | Destino | Métodos |
|---|---|---|
| `/api/posts*` | `http://192.168.0.190:8005` | solo GET; POST/PUT/PATCH/DELETE → 403 |
| `/api/bolsa*` | `http://192.168.0.190:8005` | solo GET; escritura → 403 |
| `/api/uploads*` | `http://192.168.0.190:8005` | solo GET; escritura → 403 |
| `/uploads*` | `http://192.168.0.190:8005` | solo GET; escritura → 403 |
| `/api/contacto*` | `http://127.0.0.1:8000` | todos (formularios) |
| `/api/transparencia*` | `http://127.0.0.1:8000` | todos (formularios) |
| `/health` | `http://127.0.0.1:8000/health` | diagnóstico FastAPI |
| resto (SPA) | `index.html` | si no es archivo/carpeta ni `/api`/`/uploads` |

El editor de blog **no** debe usarse contra este site público: las escrituras a posts/uploads quedan bloqueadas en el borde.

## Checklist de prueba (producción)

- [ ] `https://acerosocotlan.mx/` carga el home.
- [ ] Ruta SPA (ej. `/blog`) no da 404 de IIS (fallback a `index.html`).
- [ ] `https://acerosocotlan.mx/api/posts` → JSON de posts publicados.
- [ ] `https://acerosocotlan.mx/api/bolsa/vacantes` → JSON de vacantes.
- [ ] Una imagen `/uploads/...` se muestra en el blog.
- [ ] `POST https://acerosocotlan.mx/api/posts` → **403**.
- [ ] Formulario de contacto / transparencia envía correo (FastAPI local).
- [ ] Visitante **sin VPN** ve blog y bolsa correctamente.

## Fase 2 (después — no implementar ahora)

Cuando el sitio ya esté arriba, endurecer el canal borde → `.190` con una API key propia (no son las credenciales del túnel VPN):

1. En las reglas ARR hacia `8005`, añadir server variable / header `X-Internal-Key: <secreto>`.
2. En `webs2/API`, middleware que exija ese header (salvo lo que se decida para localhost).
3. El front **no cambia**: sigue same-origin; el browser nunca ve la key.

Las credenciales VPN autentican el **túnel de red**, no las peticiones HTTP. No se envían como header a `8005`.
