// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Premium Service
// Premium subscription management
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const logger = require('../utils/logger');
const { parseDuration, calculateExpiry, formatDuration } = require('../utils/duration');

/**
 * Add premium to a user
 * @param {string} userId - User ID to add premium
 * @param {string} duration - Duration string
 * @param {string} grantedBy - Who granted the premium
 * @returns {Promise<{success: boolean, user?: Object, expiry?: Date, error?: string}>}
 */
async function addPremium(userId, duration, grantedBy) {
    try {
        const durationMs = parseDuration(duration);

        if (durationMs === null) {
            return { success: false, error: 'invalid_duration' };
        }

        const expiry = calculateExpiry(durationMs);

        // Get current user
        const currentUser = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!currentUser) {
            return { success: false, error: 'user_not_found' };
        }

        // If user already has premium, extend the duration
        let newExpiry = expiry;
        if (currentUser.plan === 'PREMIUM' && currentUser.premiumExpiry && durationMs > 0) {
            const currentExpiry = new Date(currentUser.premiumExpiry);
            if (currentExpiry > new Date()) {
                // Add to existing expiry
                newExpiry = new Date(currentExpiry.getTime() + durationMs);
            }
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data: {
                plan: 'PREMIUM',
                premiumExpiry: newExpiry,
            }
        });

        logger.premium('ADD', grantedBy, userId, formatDuration(durationMs));

        return {
            success: true,
            user,
            expiry: newExpiry,
            duration: formatDuration(durationMs),
        };

    } catch (error) {
        logger.error(`Add premium failed: ${error.message}`, 'premium');
        return { success: false, error: 'database_error' };
    }
}

/**
 * Remove premium from a user
 * @param {string} userId - User ID
 * @param {string} removedBy - Who removed the premium
 */
async function removePremium(userId, removedBy) {
    try {
        const user = await prisma.user.update({
            where: { id: userId },
            data: {
                plan: 'FREE',
                premiumExpiry: null,
            }
        });

        logger.premium('REMOVE', removedBy, userId);

        return { success: true, user };
    } catch (error) {
        logger.error(`Remove premium failed: ${error.message}`, 'premium');
        return { success: false, error: 'database_error' };
    }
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
 * Check and expire premium subscriptions
 */
async function expirePremiumSubscriptions() {
    const expired = await prisma.user.findMany({
        where: {
            plan: 'PREMIUM',
            premiumExpiry: { lt: new Date() }
        }
    });

    for (const user of expired) {
        await prisma.user.update({
            where: { id: user.id },
            data: {
                plan: 'FREE',
                premiumExpiry: null,
            }
        });
        logger.premium('EXPIRED', 'SYSTEM', user.id);
    }

    return expired.length;
}

module.exports = {
    addPremium,
    removePremium,
    getPremiumUsers,
    expirePremiumSubscriptions,
};
