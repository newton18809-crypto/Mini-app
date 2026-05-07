const path = require('path');
const config = require('../config/env');
const { readJsonFile, writeJsonFile, isPermanent, formatMs, parseDuration } = require('../utils/helpers');

const PREMIUM_FILE = path.join(config.BOT_PROJECT_PATH, 'premium_users.json');

function getAll() {
    return readJsonFile(PREMIUM_FILE, {});
}

function save(data) {
    writeJsonFile(PREMIUM_FILE, data);
}

function list() {
    const data = getAll();
    const now = Date.now();
    return Object.entries(data).map(([id, value]) => {
        let status, expiresAt, remaining;
        if (isPermanent(value)) {
            status = 'permanent';
            expiresAt = null;
            remaining = 'Permanente';
        } else {
            const exp = Number(value);
            if (!Number.isFinite(exp)) {
                status = 'invalid';
                expiresAt = null;
                remaining = 'Inválido';
            } else if (now > exp) {
                status = 'expired';
                expiresAt = exp;
                remaining = 'Vencido';
            } else {
                status = 'active';
                expiresAt = exp;
                remaining = formatMs(exp - now);
            }
        }
        return { id, status, expiresAt, remaining, raw: value };
    });
}

function getStats() {
    const items = list();
    return {
        total: items.length,
        active: items.filter(i => i.status === 'active').length,
        permanent: items.filter(i => i.status === 'permanent').length,
        expired: items.filter(i => i.status === 'expired').length,
    };
}

function getUser(id) {
    const data = getAll();
    const value = data[String(id)];
    if (!value) return null;
    const now = Date.now();
    if (isPermanent(value)) {
        return { id: String(id), status: 'permanent', expiresAt: null, remaining: 'Permanente' };
    }
    const exp = Number(value);
    if (!Number.isFinite(exp)) return null;
    return {
        id: String(id),
        status: now > exp ? 'expired' : 'active',
        expiresAt: exp,
        remaining: now > exp ? 'Vencido' : formatMs(exp - now),
    };
}

function add(id, durationStr) {
    const ms = parseDuration(durationStr);
    if (ms === null) return { ok: false, error: 'Invalid duration format' };

    const data = getAll();
    const key = String(id);

    if (ms === Infinity) {
        data[key] = 'PERMANENTE';
    } else {
        const current = data[key];
        const currentExp = Number(current);
        const base = Number.isFinite(currentExp) && currentExp > Date.now() ? currentExp : Date.now();
        data[key] = base + ms;
    }
    save(data);
    return { ok: true, user: getUser(id) };
}

function remove(id) {
    const data = getAll();
    const key = String(id);
    if (!(key in data)) return { ok: false, error: 'User not found' };
    delete data[key];
    save(data);
    return { ok: true };
}

function extend(id, durationStr) {
    return add(id, durationStr);
}

function cleanExpired() {
    const data = getAll();
    const now = Date.now();
    let removed = 0;
    for (const [id, value] of Object.entries(data)) {
        if (isPermanent(value)) continue;
        const exp = Number(value);
        if (Number.isFinite(exp) && now > exp) {
            delete data[id];
            removed++;
        }
    }
    if (removed > 0) save(data);
    return { removed };
}

module.exports = { list, getStats, getUser, add, remove, extend, cleanExpired, getAll };
