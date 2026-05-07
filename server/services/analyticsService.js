const path = require('path');
const config = require('../config/env');
const { readJsonFile } = require('../utils/helpers');
const premiumService = require('./premiumService');
const paymentService = require('./paymentService');
const referralService = require('./referralService');
const userService = require('./userService');

function getDashboardStats() {
    const premiumStats = premiumService.getStats();
    const paymentStats = paymentService.getStats();
    const referralStats = referralService.getStats();
    const userStats = userService.getUserStats();

    return {
        users: {
            total: userStats.registeredUsers,
            dbClients: userStats.dbClients,
        },
        premium: premiumStats,
        payments: {
            total: paymentStats.totalPayments,
            totalStars: paymentStats.totalStars,
        },
        referrals: {
            total: referralStats.totalReferrals,
            activeReferrers: referralStats.activeReferrers,
        },
    };
}

function getGrowthData() {
    // Analyze payment dates for growth over time
    const paymentStats = paymentService.getStats();
    return {
        payments: paymentStats.dailyData,
    };
}

function getActivitySummary() {
    const premiumList = premiumService.list();
    const now = Date.now();

    // Expiring soon (within 24h)
    const expiringSoon = premiumList
        .filter(p => p.status === 'active' && p.expiresAt && (p.expiresAt - now) < 86400000)
        .map(p => ({ id: p.id, remaining: p.remaining }));

    // Recently expired (within 7 days)
    const recentlyExpired = premiumList
        .filter(p => p.status === 'expired' && p.expiresAt && (now - p.expiresAt) < 604800000)
        .map(p => ({ id: p.id, expiredAgo: require('../utils/helpers').formatMs(now - p.expiresAt) }));

    return {
        expiringSoon,
        recentlyExpired,
        totalActive: premiumList.filter(p => p.status === 'active').length,
        totalPermanent: premiumList.filter(p => p.status === 'permanent').length,
    };
}

module.exports = { getDashboardStats, getGrowthData, getActivitySummary };
