// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Cooldown Management System
// Per-user, per-command cooldown tracking
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const config = require('../config/config');

// In-memory cache for performance
const cooldownCache = new Map();

/**
 * Get cooldown duration based on user plan
 * @param {string} plan - User's current plan
 * @returns {number} Cooldown in milliseconds
 */
function getCooldownDuration(plan) {
    switch (plan) {
        case 'PREMIUM':
            return config.cooldowns.premium;
        case 'BOOSTER':
            return config.cooldowns.booster;
        case 'FREE':
        default:
            return config.cooldowns.free;
    }
}

/**
 * Check if user is on cooldown
 * @param {string} userId - Discord user ID
 * @param {string} command - Command name
 * @returns {Promise<{onCooldown: boolean, remaining: number}>}
 */
async function checkCooldown(userId, command) {
    const cacheKey = `${userId}:${command}`;
    const now = Date.now();

    // Check in-memory cache first
    if (cooldownCache.has(cacheKey)) {
        const expiresAt = cooldownCache.get(cacheKey);
        if (expiresAt > now) {
            return {
                onCooldown: true,
                remaining: expiresAt - now,
            };
        } else {
            cooldownCache.delete(cacheKey);
        }
    }

    // Check database for persistent cooldown
    const cooldown = await prisma.cooldown.findUnique({
        where: {
            userId_command: { userId, command }
        }
    });

    if (cooldown && new Date(cooldown.expiresAt) > new Date()) {
        // Update cache
        const expiresAt = new Date(cooldown.expiresAt).getTime();
        cooldownCache.set(cacheKey, expiresAt);

        return {
            onCooldown: true,
            remaining: expiresAt - now,
        };
    }

    return {
        onCooldown: false,
        remaining: 0,
    };
}

/**
 * Set cooldown for user
 * @param {string} userId - Discord user ID
 * @param {string} command - Command name
 * @param {string} plan - User's plan for calculating duration
 */
async function setCooldown(userId, command, plan = 'FREE') {
    const duration = getCooldownDuration(plan);
    const expiresAt = new Date(Date.now() + duration);
    const cacheKey = `${userId}:${command}`;

    // Update in-memory cache
    cooldownCache.set(cacheKey, expiresAt.getTime());

    // Persist to database
    await prisma.cooldown.upsert({
        where: {
            userId_command: { userId, command }
        },
        update: { expiresAt },
        create: { userId, command, expiresAt }
    });
}

/**
 * Clear cooldown for user
 * @param {string} userId - Discord user ID
 * @param {string} command - Command name
 */
async function clearCooldown(userId, command) {
    const cacheKey = `${userId}:${command}`;
    cooldownCache.delete(cacheKey);

    await prisma.cooldown.delete({
        where: {
            userId_command: { userId, command }
        }
    }).catch(() => { }); // Ignore if doesn't exist
}

/**
 * Clear all cooldowns for a user
 * @param {string} userId - Discord user ID
 */
async function clearAllCooldowns(userId) {
    // Clear from cache
    for (const key of cooldownCache.keys()) {
        if (key.startsWith(`${userId}:`)) {
            cooldownCache.delete(key);
        }
    }

    // Clear from database
    await prisma.cooldown.deleteMany({
        where: { userId }
    });
}

/**
 * Format remaining time to human readable
 * @param {number} ms - Milliseconds remaining
 * @returns {string}
 */
function formatRemaining(ms) {
    const seconds = Math.ceil(ms / 1000);
    if (seconds < 60) return `${seconds} segundo${seconds !== 1 ? 's' : ''}`;
    const minutes = Math.ceil(seconds / 60);
    if (minutes < 60) return `${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    const hours = Math.ceil(minutes / 60);
    return `${hours} hora${hours !== 1 ? 's' : ''}`;
}

/**
 * Cleanup expired cooldowns from database (run periodically)
 */
async function cleanupExpiredCooldowns() {
    await prisma.cooldown.deleteMany({
        where: {
            expiresAt: { lt: new Date() }
        }
    });

    // Also clean cache
    const now = Date.now();
    for (const [key, expiresAt] of cooldownCache.entries()) {
        if (expiresAt < now) {
            cooldownCache.delete(key);
        }
    }
}

module.exports = {
    getCooldownDuration,
    checkCooldown,
    setCooldown,
    clearCooldown,
    clearAllCooldowns,
    formatRemaining,
    cleanupExpiredCooldowns,
};
