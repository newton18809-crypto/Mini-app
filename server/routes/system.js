const { Router } = require('express');
const systemService = require('../services/systemService');
const { getActiveConnections } = require('../websocket/ws');

const router = Router();

router.get('/stats', (_req, res) => {
    const stats = systemService.getSystemStats();
    stats.wsConnections = getActiveConnections();
    res.json(stats);
});

router.get('/bot-status', (_req, res) => {
    res.json(systemService.getBotStatus());
});

router.get('/logs', (req, res) => {
    const { type = 'app', lines = 100, level = '', search = '' } = req.query;
    res.json(systemService.getFilteredLogs(type, Number(lines), level, search));
});

module.exports = router;
