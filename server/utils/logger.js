const fs = require('fs');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', '..', 'logs');
if (!fs.existsSync(LOG_DIR)) fs.mkdirSync(LOG_DIR, { recursive: true });

const SECURITY_LOG = path.join(LOG_DIR, 'security.log');
const APP_LOG = path.join(LOG_DIR, 'app.log');

const COLORS = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    gray: '\x1b[90m',
};

function timestamp() {
    return new Date().toISOString();
}

function appendToFile(file, line) {
    try {
        fs.appendFileSync(file, line + '\n');
    } catch {}
}

const logger = {
    info(msg, ...args) {
        const line = `[${timestamp()}] [INFO] ${msg} ${args.join(' ')}`;
        console.log(`${COLORS.cyan}[INFO]${COLORS.reset} ${msg}`, ...args);
        appendToFile(APP_LOG, line);
    },
    warn(msg, ...args) {
        const line = `[${timestamp()}] [WARN] ${msg} ${args.join(' ')}`;
        console.log(`${COLORS.yellow}[WARN]${COLORS.reset} ${msg}`, ...args);
        appendToFile(APP_LOG, line);
    },
    error(msg, ...args) {
        const line = `[${timestamp()}] [ERROR] ${msg} ${args.join(' ')}`;
        console.error(`${COLORS.red}[ERROR]${COLORS.reset} ${msg}`, ...args);
        appendToFile(APP_LOG, line);
    },
    security(msg, ip = '') {
        const line = `[${timestamp()}] [SECURITY] ${msg} | IP: ${ip}`;
        console.log(`${COLORS.magenta}[SECURITY]${COLORS.reset} ${msg} | IP: ${ip}`);
        appendToFile(SECURITY_LOG, line);
    },
    api(method, path, status, ms) {
        const color = status < 400 ? COLORS.green : status < 500 ? COLORS.yellow : COLORS.red;
        console.log(`${COLORS.gray}[API]${COLORS.reset} ${method} ${path} ${color}${status}${COLORS.reset} ${ms}ms`);
    },
};

module.exports = logger;
