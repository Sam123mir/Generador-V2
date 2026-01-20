// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - User Service
// User management operations
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const config = require('../config/config');
const logger = require('../utils/logger');

/**
 * Register a new user
 * @param {string} userId - Discord user ID
 * @param {string} username - Discord username
 * @returns {Promise<{success: boolean, user?: Object, error?: string}>}
 */
async function registerUser(userId, username) {
    try {
        // Check if already registered
        const existing = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (existing) {
            return { success: false, error: 'already_registered', user: existing };
        }

        // Create new user
        const user = await prisma.user.create({
            data: {
                id: userId,
                username: username,
                discriminator: '0',
                plan: 'FREE',
            }
        });

        logger.info(`New user registered: ${username} (${userId})`, 'user');
        return { success: true, user };

    } catch (error) {
        logger.error(`Failed to register user: ${error.message}`, 'user');
        return { success: false, error: 'database_error' };
    }
}

/**
 * Get user profile data
 * @param {string} userId - Discord user ID
 * @returns {Promise<Object|null>}
 */
async function getUserProfile(userId) {
    return await prisma.user.findUnique({
        where: { id: userId },
        include: {
            generations: {
                orderBy: { timestamp: 'desc' },
                take: 5,
            },
            warningRecords: {
                orderBy: { issuedAt: 'desc' },
                take: 5,
            },
            _count: {
                select: {
                    generations: true,
                    claimedKeys: true,
                    warningRecords: true,
                }
            }
        }
    });
}

/**
 * Update user plan
 * @param {string} userId - User ID
 * @param {string} plan - New plan
 * @param {Date|null} expiry - Expiry date (null for permanent)
 */
async function updateUserPlan(userId, plan, expiry = null) {
    return await prisma.user.update({
        where: { id: userId },
        data: {
            plan,
            premiumExpiry: expiry,
        }
    });
}

/**
 * Add warning to user
 * @param {string} userId - User to warn
 * @param {string} reason - Warning reason
 * @param {string} moderatorId - Moderator ID
 */
async function addWarning(userId, reason, moderatorId) {
    await prisma.warning.create({
        data: {
            userId,
            reason,
            issuedById: moderatorId,
        }
    });

    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
            warnings: { increment: 1 }
        }
    });

    logger.moderation(moderatorId, 'WARN', userId, reason);
    return updatedUser;
}

/**
 * Ban user
 * @param {string} userId - User to ban
 * @param {string} reason - Ban reason
 * @param {string} moderatorId - Moderator ID
 */
async function banUser(userId, reason, moderatorId) {
    const user = await prisma.user.update({
        where: { id: userId },
        data: {
            isBanned: true,
            banReason: reason,
        }
    });

    await prisma.moderationLog.create({
        data: {
            action: 'BAN',
            targetId: userId,
            moderatorId,
            reason,
        }
    });

    logger.moderation(moderatorId, 'BAN', userId, reason);
    return user;
}

/**
 * Unban user
 * @param {string} userId - User to unban
 * @param {string} moderatorId - Moderator ID
 */
async function unbanUser(userId, moderatorId) {
    const user = await prisma.user.update({
        where: { id: userId },
        data: {
            isBanned: false,
            banReason: null,
        }
    });

    await prisma.moderationLog.create({
        data: {
            action: 'UNBAN',
            targetId: userId,
            moderatorId,
        }
    });

    logger.moderation(moderatorId, 'UNBAN', userId);
    return user;
}

/**
 * Mark user as scammer
 * @param {string} userId - User ID
 */
async function markAsScammer(userId) {
    return await prisma.user.update({
        where: { id: userId },
        data: {
            isScammer: true,
            isBanned: true,
        }
    });
}

/**
 * Get all premium users
 */
async function getPremiumUsers() {
    return await prisma.user.findMany({
        where: { plan: 'PREMIUM' },
        orderBy: { premiumExpiry: 'asc' }
    });
}

/**
 * Get user statistics
 */
async function getUserStats() {
    const [total, free, premium, booster, banned] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { plan: 'FREE' } }),
        prisma.user.count({ where: { plan: 'PREMIUM' } }),
        prisma.user.count({ where: { plan: 'BOOSTER' } }),
        prisma.user.count({ where: { isBanned: true } }),
    ]);

    return { total, free, premium, booster, banned };
}

/**
 * Get recent generations for a user
 * @param {string} userId - User ID
 * @param {number} limit - Max results
 */
async function getRecentGenerations(userId, limit = 5) {
    return await prisma.generation.findMany({
        where: { userId },
        include: { service: true },
        orderBy: { createdAt: 'desc' },
        take: limit,
    });
}

module.exports = {
    registerUser,
    getUserProfile,
    updateUserPlan,
    addWarning,
    banUser,
    unbanUser,
    markAsScammer,
    getPremiumUsers,
    getUserStats,
    getRecentGenerations,
};
