const path = require('path');
const Database = require('better-sqlite3');
const config = require('../config/env');
const { readJsonFile } = require('../utils/helpers');

const ALL_USERS_FILE = path.join(config.BOT_PROJECT_PATH, 'all_users.json');
const DB_PATH = path.join(config.BOT_PROJECT_PATH, 'lib', 'db', 'clientes.db');

function getAllUsers() {
    return readJsonFile(ALL_USERS_FILE, []);
}

function getDbClients(search = '', limit = 50, offset = 0) {
    try {
        const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
        let rows, total;

        if (search) {
            const like = `%${search}%`;
            total = db.prepare(
                'SELECT COUNT(*) as count FROM clientes WHERE from_id LIKE ? OR pushname LIKE ?'
            ).get(like, like)?.count || 0;
            rows = db.prepare(
                'SELECT * FROM clientes WHERE from_id LIKE ? OR pushname LIKE ? ORDER BY from_id LIMIT ? OFFSET ?'
            ).all(like, like, limit, offset);
        } else {
            total = db.prepare('SELECT COUNT(*) as count FROM clientes').get()?.count || 0;
            rows = db.prepare('SELECT * FROM clientes ORDER BY from_id LIMIT ? OFFSET ?').all(limit, offset);
        }

        db.close();
        return { rows, total, limit, offset };
    } catch (err) {
        return { rows: [], total: 0, limit, offset, error: err.message };
    }
}

function getDbColumns() {
    try {
        const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
        const info = db.prepare("PRAGMA table_info(clientes)").all();
        db.close();
        return info.map(col => col.name);
    } catch {
        return [];
    }
}

function getUserStats() {
    const allUsers = getAllUsers();
    let dbTotal = 0;
    try {
        const db = new Database(DB_PATH, { readonly: true, fileMustExist: true });
        dbTotal = db.prepare('SELECT COUNT(*) as count FROM clientes').get()?.count || 0;
        db.close();
    } catch {}

    return {
        registeredUsers: allUsers.length,
        dbClients: dbTotal,
    };
}

module.exports = { getAllUsers, getDbClients, getDbColumns, getUserStats };
