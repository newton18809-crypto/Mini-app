const { Router } = require('express');
const premiumService = require('../services/premiumService');
const logger = require('../utils/logger');

const router = Router();

router.get('/', (_req, res) => {
    res.json({ users: premiumService.list() });
});

router.get('/stats', (_req, res) => {
    res.json(premiumService.getStats());
});

router.get('/:id', (req, res) => {
    const user = premiumService.getUser(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
});

router.post('/add', (req, res) => {
    const { id, duration } = req.body;
    if (!id || !duration) return res.status(400).json({ error: 'id and duration required' });

    logger.info(`Premium add: ${id} for ${duration}`);
    const result = premiumService.add(id, duration);
    res.json(result);
});

router.post('/extend', (req, res) => {
    const { id, duration } = req.body;
    if (!id || !duration) return res.status(400).json({ error: 'id and duration required' });

    logger.info(`Premium extend: ${id} for ${duration}`);
    const result = premiumService.extend(id, duration);
    res.json(result);
});

router.delete('/:id', (req, res) => {
    logger.info(`Premium remove: ${req.params.id}`);
    const result = premiumService.remove(req.params.id);
    if (!result.ok) return res.status(404).json(result);
    res.json(result);
});

router.post('/clean-expired', (_req, res) => {
    const result = premiumService.cleanExpired();
    logger.info(`Cleaned ${result.removed} expired premium users`);
    res.json(result);
});

module.exports = router;
