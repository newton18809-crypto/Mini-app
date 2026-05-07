require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });

const config = {
    PORT:              Number(process.env.PORT) || 3000,
    HOST:              process.env.HOST || '0.0.0.0',
    BOT_TOKEN:         process.env.BOT_TOKEN || '',
    ADMIN_ID:          String(process.env.ADMIN_ID || '7046308321'),
    BOT_PROJECT_PATH:  process.env.BOT_PROJECT_PATH || '/root/Ohmy',
    SESSION_SECRET:    process.env.SESSION_SECRET || require('crypto').randomBytes(32).toString('hex'),
    RATE_LIMIT_WINDOW: Number(process.env.RATE_LIMIT_WINDOW_MS) || 60000,
    RATE_LIMIT_MAX:    Number(process.env.RATE_LIMIT_MAX) || 100,
    NODE_ENV:          process.env.NODE_ENV || 'development',
};

module.exports = config;
