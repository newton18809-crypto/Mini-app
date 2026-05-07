const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('../config/env');

// Helmet — HTTP security headers
function helmetMiddleware() {
    return helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://telegram.org", "https://cdn.tailwindcss.com", "https://cdn.jsdelivr.net"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'", "ws:", "wss:"],
                frameSrc: ["'self'"],
                frameAncestors: ["'self'", "https://web.telegram.org", "https://*.telegram.org"],
            },
        },
        crossOriginEmbedderPolicy: false,
        crossOriginOpenerPolicy: false,
    });
}

// Rate limiter
function rateLimiter() {
    return rateLimit({
        windowMs: config.RATE_LIMIT_WINDOW,
        max: config.RATE_LIMIT_MAX,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'Too many requests. Try again later.' },
        keyGenerator: (req) => req.headers['x-admin-id'] || req.ip,
    });
}

// API rate limiter (stricter)
function apiRateLimiter() {
    return rateLimit({
        windowMs: 60000,
        max: 60,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: 'API rate limit exceeded.' },
    });
}

// Sanitize input
function sanitizeInput(req, _res, next) {
    if (req.body && typeof req.body === 'object') {
        if (typeof req.body.initData === 'string') {
            req._rawInitData = req.body.initData;
        }
        sanitizeObject(req.body);
    }
    if (req.query && typeof req.query === 'object') {
        sanitizeObject(req.query);
    }
    if (req.params && typeof req.params === 'object') {
        sanitizeObject(req.params);
    }
    next();
}

function sanitizeObject(obj) {
    for (const key of Object.keys(obj)) {
        if (typeof obj[key] === 'string') {
            obj[key] = obj[key].replace(/[<>]/g, '');
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizeObject(obj[key]);
        }
    }
}

module.exports = { helmetMiddleware, rateLimiter, apiRateLimiter, sanitizeInput };
