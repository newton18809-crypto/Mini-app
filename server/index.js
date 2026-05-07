const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const config = require('./config/env');
const logger = require('./utils/logger');
const { helmetMiddleware, rateLimiter, apiRateLimiter, sanitizeInput } = require('./middlewares/security');
const { requireAuth } = require('./middlewares/auth');
const wsServer = require('./websocket/ws');

const app = express();
const server = http.createServer(app);

// ── Global Middleware ──
app.use(helmetMiddleware());
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));
app.use(rateLimiter());
app.use(sanitizeInput);

// Request logging
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        logger.api(req.method, req.path, res.statusCode, Date.now() - start);
    });
    next();
});

// ── Static Files (Frontend) ──
app.use(express.static(path.join(__dirname, '..', 'client'), {
    maxAge: '1h',
    index: 'index.html',
}));

// ── Auth Routes (public) ──
app.use('/api/auth', require('./routes/auth'));

// ── Health check (public) ──
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', uptime: process.uptime(), ts: Date.now() });
});

// ── Protected API Routes ──
const api = express.Router();
api.use(requireAuth);
api.use(apiRateLimiter());

api.use('/users', require('./routes/users'));
api.use('/premium', require('./routes/premium'));
api.use('/payments', require('./routes/payments'));
api.use('/referrals', require('./routes/referrals'));
api.use('/system', require('./routes/system'));
api.use('/files', require('./routes/files'));
api.use('/analytics', require('./routes/analytics'));

app.use('/api', api);

// ── 404 for API routes ──
app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// ── SPA fallback ──
app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

// ── Global error handler ──
app.use((err, _req, res, _next) => {
    logger.error('Unhandled error:', err.message);
    res.status(500).json({ error: 'Internal server error' });
});

// ── Start ──
wsServer.init(server);

server.listen(config.PORT, config.HOST, () => {
    logger.info(`╔══════════════════════════════════════════╗`);
    logger.info(`║  ChocoPlus Admin Panel v1.0              ║`);
    logger.info(`║  http://${config.HOST}:${config.PORT}                ║`);
    logger.info(`║  Bot path: ${config.BOT_PROJECT_PATH}              ║`);
    logger.info(`║  Admin ID: ${config.ADMIN_ID}                ║`);
    logger.info(`║  Token: ${config.BOT_TOKEN ? 'configured' : 'NOT SET'}                    ║`);
    logger.info(`╚══════════════════════════════════════════╝`);
});
