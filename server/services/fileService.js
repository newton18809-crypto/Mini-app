const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { formatBytes } = require('../utils/helpers');

const ALLOWED_ROOT = config.BOT_PROJECT_PATH;

// Prevent path traversal
function resolveSafe(relativePath) {
    const resolved = path.resolve(ALLOWED_ROOT, relativePath || '');
    if (!resolved.startsWith(ALLOWED_ROOT)) return null;
    return resolved;
}

function listDirectory(relativePath = '') {
    const absPath = resolveSafe(relativePath);
    if (!absPath || !fs.existsSync(absPath)) {
        return { error: 'Path not found', items: [] };
    }

    const stat = fs.statSync(absPath);
    if (!stat.isDirectory()) {
        return { error: 'Not a directory', items: [] };
    }

    try {
        const entries = fs.readdirSync(absPath, { withFileTypes: true });
        const items = entries
            .filter(e => !e.name.startsWith('.') || e.name === '.env.example')
            .filter(e => e.name !== 'node_modules')
            .map(entry => {
                const fullPath = path.join(absPath, entry.name);
                try {
                    const entryStat = fs.statSync(fullPath);
                    return {
                        name: entry.name,
                        type: entry.isDirectory() ? 'directory' : 'file',
                        size: entry.isFile() ? formatBytes(entryStat.size) : null,
                        sizeBytes: entry.isFile() ? entryStat.size : 0,
                        modified: entryStat.mtime.toISOString(),
                        extension: entry.isFile() ? path.extname(entry.name).slice(1) : null,
                    };
                } catch {
                    return {
                        name: entry.name,
                        type: entry.isDirectory() ? 'directory' : 'file',
                        size: null,
                        modified: null,
                    };
                }
            })
            .sort((a, b) => {
                if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
                return a.name.localeCompare(b.name);
            });

        return {
            path: path.relative(ALLOWED_ROOT, absPath) || '/',
            items,
            total: items.length,
        };
    } catch (err) {
        return { error: err.message, items: [] };
    }
}

function readFile(relativePath) {
    const absPath = resolveSafe(relativePath);
    if (!absPath || !fs.existsSync(absPath)) {
        return { error: 'File not found' };
    }

    const stat = fs.statSync(absPath);
    if (stat.isDirectory()) return { error: 'Path is a directory' };
    if (stat.size > 1024 * 1024) return { error: 'File too large (>1MB)' };

    // Only allow text files
    const ext = path.extname(absPath).toLowerCase();
    const textExts = ['.js', '.json', '.txt', '.md', '.env', '.yaml', '.yml', '.toml', '.cfg', '.log', '.sh', '.html', '.css'];
    if (!textExts.includes(ext) && ext !== '') {
        return { error: 'Binary file — cannot display' };
    }

    try {
        const content = fs.readFileSync(absPath, 'utf8');
        return {
            path: path.relative(ALLOWED_ROOT, absPath),
            name: path.basename(absPath),
            extension: ext.slice(1),
            size: formatBytes(stat.size),
            modified: stat.mtime.toISOString(),
            content: content.slice(0, 100000), // Max 100KB
        };
    } catch (err) {
        return { error: err.message };
    }
}

module.exports = { listDirectory, readFile };
