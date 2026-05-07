const crypto = require('crypto');
const config = require('../config/env');
const logger = require('../utils/logger');

// Active sessions: token -> { adminId, createdAt, lastActivity }
const sessions = new Map();
const SESSION_TTL = 24 * 60 * 60 * 1000; // 24 hours

// Clean expired sessions every 10 min
setInterval(() => {
    const now = Date.now();
    for (const [token, session] of sessions) {
        if (now - session.lastActivity > SESSION_TTL) {
            sessions.delete(token);
        }
    }
}, 600000);

/**
 * Validate Telegram WebApp InitData
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
function validateInitData(initDataRaw) {
    if (!initDataRaw || !config.BOT_TOKEN) return null;

    try {
        const params = new URLSearchParams(initDataRaw);
        const hash = params.get('hash');
        if (!hash) return null;

        params.delete('hash');
        const entries = [...params.entries()].sort(([a], [b]) => a.localeCompare(b));
        const dataCheckString = entries.map(([k, v]) => `${k}=${v}`).join('\n');

        const secretKey = crypto
            .createHmac('sha256', 'WebAppData')
            .update(config.BOT_TOKEN)
            .digest();

        const calculatedHash = crypto
            .createHmac('sha256', secretKey)
            .update(dataCheckString)
            .digest('hex');

        if (calculatedHash !== hash) return null;

        // Check auth_date is not too old (5 minutes)
        const authDate = Number(params.get('auth_date'));
        if (Math.abs(Date.now() / 1000 - authDate) > 300) return null;

        const userStr = params.get('user');
        if (!userStr) return null;

        return JSON.parse(userStr);
    } catch (err) {
        logger.warn('InitData validation error', err.message);
        return null;
    }
}

/**
 * Login endpoint handler
 */
function handleLogin(req, res) {
    const { initData } = req.body;

    if (!initData) {
        logger.security('Login attempt with no initData', req.ip);
        return res.status(401).json({ error: 'No authentication data provided.' });
    }

    const user = validateInitData(initData);

    if (!user) {
        logger.security('Invalid initData', req.ip);
        return res.status(401).json({ error: 'Invalid authentication.' });
    }

    if (String(user.id) !== config.ADMIN_ID) {
        logger.security(`Unauthorized access attempt by user ${user.id} (@${user.username || 'unknown'})`, req.ip);
        return res.status(403).json({ error: 'Access Denied.' });
    }

    // Create session token
    const token = crypto.randomBytes(48).toString('hex');
    sessions.set(token, {
        adminId: String(user.id),
        username: user.username || '',
        createdAt: Date.now(),
        lastActivity: Date.now(),
    });

    logger.info(`Admin login: ${user.id} (@${user.username || 'unknown'})`);

    return res.json({
        token,
        user: {
            id: user.id,
            first_name: user.first_name,
            username: user.username,
        },
    });
}

/**
 * Dev login — only available when BOT_TOKEN is not set (development mode)
 */
function handleDevLogin(req, res) {
    if (config.BOT_TOKEN && config.BOT_TOKEN.length > 10) {
        return res.status(403).json({ error: 'Dev login disabled in production.' });
    }

    const token = crypto.randomBytes(48).toString('hex');
    sessions.set(token, {
        adminId: config.ADMIN_ID,
        username: 'dev_admin',
        createdAt: Date.now(),
        lastActivity: Date.now(),
    });

    logger.info('Dev login used (no BOT_TOKEN configured)');
    return res.json({
        token,
        user: { id: Number(config.ADMIN_ID), first_name: 'Admin', username: 'dev_admin' },
    });
}

/**
 * Auth middleware — validates session token for API routes
 */
function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required.' });
    }

    const token = authHeader.slice(7);
    const session = sessions.get(token);

    if (!session) {
        return res.status(401).json({ error: 'Invalid or expired session.' });
    }

    if (Date.now() - session.lastActivity > SESSION_TTL) {
        sessions.delete(token);
        return res.status(401).json({ error: 'Session expired.' });
    }

    if (session.adminId !== config.ADMIN_ID) {
        sessions.delete(token);
        logger.security(`Token used by non-admin: ${session.adminId}`);
        return res.status(403).json({ error: 'Access Denied.' });
    }

    session.lastActivity = Date.now();
    req.adminId = session.adminId;
    next();
}

module.exports = { handleLogin, handleDevLogin, requireAuth, validateInitData };
