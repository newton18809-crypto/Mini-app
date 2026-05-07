const { WebSocketServer } = require('ws');
const logger = require('../utils/logger');
const systemService = require('../services/systemService');
const analyticsService = require('../services/analyticsService');
const premiumService = require('../services/premiumService');

let wss = null;
const clients = new Set();

function getActiveConnections() {
    return clients.size;
}

function init(server) {
    wss = new WebSocketServer({ server, path: '/ws' });

    wss.on('connection', (ws, req) => {
        const url = new URL(req.url, 'http://localhost');
        const token = url.searchParams.get('token');

        if (!token) {
            ws.close(4001, 'No token');
            return;
        }

        clients.add(ws);
        logger.info(`WebSocket client connected (total: ${clients.size})`);
        broadcastConnectionCount();

        ws.on('close', () => {
            clients.delete(ws);
            logger.info(`WebSocket client disconnected (total: ${clients.size})`);
            broadcastConnectionCount();
        });

        ws.on('error', () => {
            clients.delete(ws);
        });

        ws.on('message', (raw) => {
            try {
                const msg = JSON.parse(raw);
                if (msg.type === 'ping') sendTo(ws, 'pong', { ts: Date.now() });
            } catch {}
        });

        // Send initial data
        const sysStats = systemService.getSystemStats();
        sysStats.wsConnections = clients.size;
        sendTo(ws, 'system', sysStats);
        sendTo(ws, 'connections', { count: clients.size });
    });

    // Broadcast system stats every 5 seconds
    setInterval(() => {
        if (clients.size === 0) return;
        const stats = systemService.getSystemStats();
        stats.wsConnections = clients.size;
        broadcast('system', stats);
    }, 5000);

    // Broadcast dashboard stats every 15 seconds
    setInterval(() => {
        if (clients.size === 0) return;
        broadcast('dashboard', analyticsService.getDashboardStats());
    }, 15000);

    // Broadcast premium countdowns every 30 seconds
    setInterval(() => {
        if (clients.size === 0) return;
        broadcast('premium_list', { users: premiumService.list() });
    }, 30000);

    logger.info('WebSocket server initialized');
}

function sendTo(ws, type, data) {
    if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({ type, data, ts: Date.now() }));
    }
}

function broadcast(type, data) {
    const msg = JSON.stringify({ type, data, ts: Date.now() });
    for (const client of clients) {
        if (client.readyState === client.OPEN) {
            client.send(msg);
        }
    }
}

function broadcastConnectionCount() {
    broadcast('connections', { count: clients.size });
}

module.exports = { init, broadcast, getActiveConnections };
