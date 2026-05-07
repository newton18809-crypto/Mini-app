const { Router } = require('express');
const paymentService = require('../services/paymentService');

const router = Router();

router.get('/', (req, res) => {
    const { limit = 50, offset = 0 } = req.query;
    res.json(paymentService.list(Number(limit), Number(offset)));
});

router.get('/stats', (_req, res) => {
    res.json(paymentService.getStats());
});

module.exports = router;
