const os = require('os');
const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { getDirSize, formatBytes } = require('../utils/helpers');

const startTime = Date.now();

function getSystemStats() {
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const uptime = process.uptime();

    // CPU usage
    const cpuUsage = process.cpuUsage();
    const cpuPercent = Math.min(100,
        ((cpuUsage.user + cpuUsage.system) / 1000000 / uptime * 100) / cpus.length
    );

    // Process memory
    const memUsage = process.memoryUsage();

    return {
        platform: os.platform(),
        arch: os.arch(),
        hostname: os.hostname(),
        nodeVersion: process.version,
        uptime: {
            process: formatUptime(uptime),
            system: formatUptime(os.uptime()),
            panelStarted: new Date(startTime).toISOString(),
        },
        cpu: {
            model: cpus[0]?.model || 'Unknown',
            cores: cpus.length,
            usage: Math.round(cpuPercent * 10) / 10,
        },
        memory: {
            total: formatBytes(totalMem),
            used: formatBytes(usedMem),
            free: formatBytes(freeMem),
            usagePercent: Math.round((usedMem / totalMem) * 100),
            process: {
                rss: formatBytes(memUsage.rss),
                heapUsed: formatBytes(memUsage.heapUsed),
                heapTotal: formatBytes(memUsage.heapTotal),
            },
        },
        loadAvg: os.loadavg().map(v => Math.round(v * 100) / 100),
    };
}

function getBotStatus() {
    const botPath = config.BOT_PROJECT_PATH;
    const result = {
        projectPath: botPath,
        exists: fs.existsSync(botPath),
        files: {},
        sessions: { count: 0, size: '0 B' },
    };

    if (!result.exists) return result;

    // Check key files
    const keyFiles = [
        'premium_users.json',
        'referrals.json',
        'star_payments.json',
        'all_users.json',
        'config.js',
        'messages.js',
        'connection.js',
    ];

    for (const file of keyFiles) {
        const fp = path.join(botPath, file);
        if (fs.existsSync(fp)) {
            const stat = fs.statSync(fp);
            result.files[file] = {
                exists: true,
                size: formatBytes(stat.size),
                modified: stat.mtime.toISOString(),
            };
        } else {
            result.files[file] = { exists: false };
        }
    }

    // Session folder
    const sessionPath = path.join(botPath, 'lib', 'session');
    if (fs.existsSync(sessionPath)) {
        try {
            const entries = fs.readdirSync(sessionPath, { withFileTypes: true });
            const dirs = entries.filter(e => e.isDirectory());
            result.sessions.count = dirs.length;
            result.sessions.size = formatBytes(getDirSize(sessionPath));
            result.sessions.list = dirs.map(d => d.name).slice(0, 50);
        } catch {}
    }

    return result;
}

function getLogs(type = 'app', lines = 100) {
    const logDir = path.join(__dirname, '..', '..', 'logs');
    const logFile = type === 'security'
        ? path.join(logDir, 'security.log')
        : path.join(logDir, 'app.log');

    if (!fs.existsSync(logFile)) return [];

    try {
        const content = fs.readFileSync(logFile, 'utf8');
        return content.split('\n').filter(Boolean).slice(-lines).reverse();
    } catch {
        return [];
    }
}

function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const parts = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    parts.push(`${s}s`);
    return parts.join(' ');
}

function getFilteredLogs(type = 'app', lines = 100, level = '', search = '') {
    const logDir = path.join(__dirname, '..', '..', 'logs');
    const logFile = type === 'security'
        ? path.join(logDir, 'security.log')
        : path.join(logDir, 'app.log');

    if (!fs.existsSync(logFile)) return { logs: [], total: 0 };

    try {
        const content = fs.readFileSync(logFile, 'utf8');
        let allLines = content.split('\n').filter(Boolean);
        const total = allLines.length;

        if (level) {
            const lvl = level.toUpperCase();
            allLines = allLines.filter(l => l.includes(`[${lvl}]`));
        }
        if (search) {
            const s = search.toLowerCase();
            allLines = allLines.filter(l => l.toLowerCase().includes(s));
        }

        return {
            logs: allLines.slice(-lines).reverse(),
            total,
            filtered: allLines.length,
        };
    } catch {
        return { logs: [], total: 0, filtered: 0 };
    }
}

module.exports = { getSystemStats, getBotStatus, getLogs, getFilteredLogs };
