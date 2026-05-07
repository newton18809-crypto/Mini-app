const { Router } = require('express');
const referralService = require('../services/referralService');

const router = Router();

router.get('/', (_req, res) => {
    res.json({ users: referralService.list() });
});

router.get('/stats', (_req, res) => {
    res.json(referralService.getStats());
});

router.get('/top', (req, res) => {
    const limit = Number(req.query.limit) || 10;
    res.json({ top: referralService.getTopReferrers(limit) });
});

module.exports = router;
