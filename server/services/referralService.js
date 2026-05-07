const path = require('path');
const config = require('../config/env');
const { readJsonFile } = require('../utils/helpers');

const REFERRALS_FILE = path.join(config.BOT_PROJECT_PATH, 'referrals.json');

function getAll() {
    const data = readJsonFile(REFERRALS_FILE, { users: {} });
    if (!data || !data.users) return { users: {} };
    return data;
}

function list() {
    const data = getAll();
    return Object.entries(data.users).map(([userId, record]) => ({
        userId,
        username: record.username || '',
        firstName: record.first_name || '',
        lastName: record.last_name || '',
        referredBy: record.referred_by || null,
        totalInvites: Number(record.total_invites || 0),
        cycleInvites: Number(record.cycle_invites || 0),
        totalMinutesEarned: Number(record.total_minutes_earned || 0),
        cooldownUntil: record.cooldown_until || null,
        lastReferralAt: record.last_referral_at || null,
        invitees: record.invitees || [],
    }));
}

function getStats() {
    const items = list();
    const totalReferrals = items.reduce((sum, i) => sum + i.totalInvites, 0);
    const totalMinutes = items.reduce((sum, i) => sum + i.totalMinutesEarned, 0);
    const activeReferrers = items.filter(i => i.totalInvites > 0).length;
    const onCooldown = items.filter(i => {
        if (!i.cooldownUntil) return false;
        return new Date(i.cooldownUntil).getTime() > Date.now();
    }).length;

    return {
        totalUsers: items.length,
        totalReferrals,
        totalMinutesGiven: totalMinutes,
        activeReferrers,
        onCooldown,
    };
}

function getTopReferrers(limit = 10) {
    return list()
        .filter(i => i.totalInvites > 0)
        .sort((a, b) => b.totalInvites - a.totalInvites || b.totalMinutesEarned - a.totalMinutesEarned)
        .slice(0, limit);
}

module.exports = { list, getStats, getTopReferrers, getAll };
