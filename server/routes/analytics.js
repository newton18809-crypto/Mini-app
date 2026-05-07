const { Router } = require('express');
const analyticsService = require('../services/analyticsService');

const router = Router();

router.get('/dashboard', (_req, res) => {
    res.json(analyticsService.getDashboardStats());
});

router.get('/growth', (_req, res) => {
    res.json(analyticsService.getGrowthData());
});

router.get('/activity', (_req, res) => {
    res.json(analyticsService.getActivitySummary());
});

module.exports = router;
