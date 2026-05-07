const { Router } = require('express');
const systemService = require('../services/systemService');

const router = Router();

router.get('/stats', (_req, res) => {
    res.json(systemService.getSystemStats());
});

router.get('/bot-status', (_req, res) => {
    res.json(systemService.getBotStatus());
});

router.get('/logs', (req, res) => {
    const { type = 'app', lines = 100 } = req.query;
    res.json({ logs: systemService.getLogs(type, Number(lines)) });
});

module.exports = router;
