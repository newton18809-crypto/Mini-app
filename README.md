# ChocoPlus Admin Panel v1.0

Panel de administración premium para el bot de Telegram ChocoPlus.
Acceso exclusivo para ADMIN_ID mediante validación de Telegram WebApp InitData.

## Requisitos

- Node.js ≥ 18
- PM2 (global): `npm install -g pm2`

## Instalación en VPS

```bash
# 1. Copiar el proyecto al VPS
scp -r admin-panel/ root@213.199.48.229:/root/admin-panel/

# 2. Conectarse al VPS
ssh root@213.199.48.229

# 3. Ir al directorio
cd /root/admin-panel

# 4. Instalar dependencias
npm install --production

# 5. Configurar variables de entorno
cp .env.example .env
nano .env
# Completar: BOT_TOKEN, verificar BOT_PROJECT_PATH, generar SESSION_SECRET

# 6. Iniciar con PM2
npm run pm2:start

# 7. Verificar
pm2 status
curl http://localhost:3000/api/health
```

## Variables de entorno (.env)

| Variable | Descripción | Requerido |
|---|---|---|
| `BOT_TOKEN` | Token del bot de Telegram | Sí |
| `ADMIN_ID` | ID del admin de Telegram | Sí (default: 7046308321) |
| `PORT` | Puerto del servidor | No (default: 3000) |
| `HOST` | Host del servidor | No (default: 0.0.0.0) |
| `BOT_PROJECT_PATH` | Ruta al proyecto del bot | Sí (default: /root/Ohmy) |
| `SESSION_SECRET` | Secreto para sesiones | Recomendado |
| `RATE_LIMIT_WINDOW_MS` | Ventana de rate limit (ms) | No (default: 60000) |
| `RATE_LIMIT_MAX` | Max requests por ventana | No (default: 100) |

## Acceso

1. En tu bot de Grammy, configura un comando que abra la mini app:
```javascript
bot.command('admin', async (ctx) => {
    if (String(ctx.from.id) !== '7046308321') return;
    await ctx.reply('Panel Admin', {
        reply_markup: {
            inline_keyboard: [[{
                text: '🎛 Abrir Panel Admin',
                web_app: { url: 'http://213.199.48.229:3000' }
            }]]
        }
    });
});
```

2. Abre el panel desde Telegram → el botón WebApp.
3. La autenticación se valida automáticamente con `initData`.

## Estructura

```
admin-panel/
├── server/
│   ├── index.js              # Entry point Express
│   ├── config/env.js         # Configuración .env
│   ├── routes/               # Rutas API REST
│   │   ├── auth.js           # Login / autenticación
│   │   ├── users.js          # Usuarios (SQLite + JSON)
│   │   ├── premium.js        # Gestión premium
│   │   ├── payments.js       # Historial de pagos
│   │   ├── referrals.js      # Sistema de referidos
│   │   ├── system.js         # Stats del sistema
│   │   ├── files.js          # Explorador de archivos
│   │   └── analytics.js      # Analytics / dashboard
│   ├── services/             # Lógica de negocio
│   │   ├── premiumService.js
│   │   ├── userService.js
│   │   ├── paymentService.js
│   │   ├── referralService.js
│   │   ├── systemService.js
│   │   ├── fileService.js
│   │   └── analyticsService.js
│   ├── middlewares/
│   │   ├── auth.js           # Validación InitData + sesiones
│   │   └── security.js       # Helmet, rate limit, sanitización
│   ├── utils/
│   │   ├── logger.js         # Sistema de logs
│   │   └── helpers.js        # Utilidades
│   └── websocket/ws.js       # WebSocket live updates
├── client/
│   ├── index.html            # SPA principal
│   ├── css/styles.css        # Estilos glassmorphism
│   └── js/
│       ├── app.js            # Router / estado global
│       ├── api.js            # Cliente API REST
│       ├── components/       # Páginas del dashboard
│       │   ├── dashboard.js
│       │   ├── users.js
│       │   ├── premium.js
│       │   ├── payments.js
│       │   ├── referrals.js
│       │   ├── system.js
│       │   ├── files.js
│       │   ├── analytics.js
│       │   └── logs.js
│       └── utils/
│           ├── toast.js      # Notificaciones toast
│           └── charts.js     # Chart.js wrapper
├── logs/                     # Logs automáticos
├── .env.example
├── ecosystem.config.js       # PM2 config
├── package.json
└── README.md
```

## API Endpoints

Todos los endpoints (excepto auth y health) requieren `Authorization: Bearer <token>`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Login con initData |
| GET | `/api/health` | Health check |
| GET | `/api/users` | Lista de usuarios (paginado) |
| GET | `/api/users/stats` | Estadísticas de usuarios |
| GET | `/api/premium` | Lista premium |
| GET | `/api/premium/stats` | Stats premium |
| POST | `/api/premium/add` | Agregar premium |
| POST | `/api/premium/extend` | Extender premium |
| DELETE | `/api/premium/:id` | Quitar premium |
| POST | `/api/premium/clean-expired` | Limpiar expirados |
| GET | `/api/payments` | Historial pagos |
| GET | `/api/payments/stats` | Stats pagos |
| GET | `/api/referrals` | Lista referidos |
| GET | `/api/referrals/stats` | Stats referidos |
| GET | `/api/referrals/top` | Top referidores |
| GET | `/api/system/stats` | Stats del sistema |
| GET | `/api/system/bot-status` | Estado del bot |
| GET | `/api/system/logs` | Logs del panel |
| GET | `/api/files/list` | Explorador archivos |
| GET | `/api/files/read` | Leer archivo |
| GET | `/api/analytics/dashboard` | Dashboard stats |
| GET | `/api/analytics/growth` | Datos de crecimiento |
| GET | `/api/analytics/activity` | Actividad reciente |
| WS | `/ws?token=<token>` | WebSocket live updates |

## Seguridad

- Validación de Telegram WebApp InitData (HMAC-SHA256)
- Solo ADMIN_ID tiene acceso
- Sesiones con tokens de 48 bytes
- Helmet (HTTP security headers)
- Rate limiting (100 req/min general, 60 req/min API)
- Sanitización de input
- Logs de seguridad separados
- Path traversal protection en explorador de archivos
- No expone información sensible en errores

## Scripts

```bash
npm start           # Iniciar servidor
npm run dev         # Modo desarrollo (auto-reload)
npm run pm2:start   # Iniciar con PM2
npm run pm2:stop    # Detener PM2
npm run pm2:restart # Reiniciar PM2
npm run pm2:logs    # Ver logs PM2
```
