const path = require('path');
const config = require('../config/env');
const { readJsonFile } = require('../utils/helpers');

const PAYMENTS_FILE = path.join(config.BOT_PROJECT_PATH, 'star_payments.json');

function getAll() {
    return readJsonFile(PAYMENTS_FILE, {});
}

function list(limit = 50, offset = 0) {
    const payments = getAll();
    const entries = Object.entries(payments)
        .map(([chargeId, payment]) => ({
            chargeId,
            ...payment,
            paid_at_ts: new Date(payment.paid_at || 0).getTime(),
        }))
        .sort((a, b) => b.paid_at_ts - a.paid_at_ts);

    return {
        items: entries.slice(offset, offset + limit),
        total: entries.length,
    };
}

function getStats() {
    const payments = getAll();
    const entries = Object.values(payments);
    const totalStars = entries.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0);

    // Daily stats (last 30 days)
    const now = Date.now();
    const thirtyDays = 30 * 86400000;
    const dailyMap = {};

    for (const payment of entries) {
        const ts = new Date(payment.paid_at || 0).getTime();
        if (now - ts > thirtyDays) continue;
        const dateKey = new Date(ts).toISOString().split('T')[0];
        if (!dailyMap[dateKey]) dailyMap[dateKey] = { count: 0, stars: 0 };
        dailyMap[dateKey].count++;
        dailyMap[dateKey].stars += Number(payment.total_amount) || 0;
    }

    // Fill missing days
    const dailyData = [];
    for (let i = 29; i >= 0; i--) {
        const date = new Date(now - i * 86400000).toISOString().split('T')[0];
        dailyData.push({
            date,
            count: dailyMap[date]?.count || 0,
            stars: dailyMap[date]?.stars || 0,
        });
    }

    return {
        totalPayments: entries.length,
        totalStars,
        avgStarsPerPayment: entries.length ? Math.round(totalStars / entries.length) : 0,
        dailyData,
    };
}

module.exports = { list, getStats, getAll };
