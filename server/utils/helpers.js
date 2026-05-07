const fs = require('fs');
const path = require('path');

/**
 * Safely read and parse a JSON file
 */
function readJsonFile(filePath, fallback = null) {
    try {
        if (!fs.existsSync(filePath)) return fallback;
        const raw = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(raw);
    } catch {
        return fallback;
    }
}

/**
 * Safely write JSON to a file
 */
function writeJsonFile(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Check if a premium value means permanent
 */
function isPermanent(val) {
    return typeof val === 'string' && ['permanente', 'perm'].includes(val.toLowerCase());
}

/**
 * Format remaining milliseconds to human-readable
 */
function formatMs(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '0m';
    const totalMin = Math.ceil(ms / 60000);
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    const m = totalMin % 60;
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
}

/**
 * Parse duration string to milliseconds
 */
function parseDuration(str) {
    const s = String(str).trim().toLowerCase();
    if (isPermanent(s)) return Infinity;
    if (/^\d+min$/.test(s)) return parseInt(s, 10) * 60000;

    const unit = s.slice(-1);
    const qty = parseInt(s.slice(0, -1), 10);
    if (!Number.isFinite(qty) || qty <= 0) return null;

    const multipliers = { d: 86400000, s: 604800000, m: 2592000000, a: 31536000000, h: 3600000 };
    return multipliers[unit] ? qty * multipliers[unit] : null;
}

/**
 * Get directory size in bytes
 */
function getDirSize(dir) {
    let size = 0;
    try {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isFile()) {
                size += fs.statSync(fullPath).size;
            } else if (entry.isDirectory()) {
                size += getDirSize(fullPath);
            }
        }
    } catch {}
    return size;
}

/**
 * Format bytes to human-readable
 */
function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Escape HTML characters
 */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

module.exports = {
    readJsonFile,
    writeJsonFile,
    isPermanent,
    formatMs,
    parseDuration,
    getDirSize,
    formatBytes,
    escapeHtml,
};
