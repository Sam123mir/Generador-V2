// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Key Service
// Premium key generation and claiming
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const logger = require('../utils/logger');
const { parseDuration, formatDuration, isPermanent } = require('../utils/duration');
const { customAlphabet } = require('nanoid');

// Generate custom keys like: SYNTH-XXXX-XXXX-XXXX
const generateKeyId = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 4);

/**
 * Generate a new premium key
 * @param {string} duration - Duration string
 * @param {string} createdBy - Creator user ID
 * @returns {Promise<{success: boolean, key?: string, error?: string}>}
 */
async function generateKey(duration, createdBy) {
    try {
        const durationMs = parseDuration(duration);

        if (durationMs === null) {
            return { success: false, error: 'invalid_duration' };
        }

        // Generate unique key
        const keyId = `SYNTH-${generateKeyId()}-${generateKeyId()}-${generateKeyId()}`;

        const key = await prisma.key.create({
            data: {
                id: keyId,
                duration: formatDuration(durationMs),
                durationMs: BigInt(durationMs),
                createdById: createdBy,
            }
        });

        logger.info(`Key generated: ${keyId} (${formatDuration(durationMs)}) by ${createdBy}`, 'key');

        return {
            success: true,
            key: keyId,
            duration: formatDuration(durationMs),
        };

    } catch (error) {
        logger.error(`Key generation failed: ${error.message}`, 'key');
        return { success: false, error: 'database_error' };
    }
}

/**
 * Claim a premium key
 * @param {string} keyId - Key to claim
 * @param {string} userId - User claiming the key
 * @returns {Promise<{success: boolean, duration?: string, expiry?: Date, error?: string}>}
 */
async function claimKey(keyId, userId) {
    try {
        // Find key
        const key = await prisma.key.findUnique({
            where: { id: keyId.toUpperCase() }
        });

        if (!key) {
            return { success: false, error: 'key_not_found' };
        }

        if (key.used) {
            return { success: false, error: 'key_already_used' };
        }

        // Get user
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return { success: false, error: 'user_not_found' };
        }

        // Calculate new expiry
        const durationMs = Number(key.durationMs);
        let newExpiry = null;

        if (durationMs > 0) {
            // If user already has premium, extend
            if (user.plan === 'PREMIUM' && user.premiumExpiry) {
                const currentExpiry = new Date(user.premiumExpiry);
                if (currentExpiry > new Date()) {
                    newExpiry = new Date(currentExpiry.getTime() + durationMs);
                } else {
                    newExpiry = new Date(Date.now() + durationMs);
                }
            } else {
                newExpiry = new Date(Date.now() + durationMs);
            }
        }
        // If durationMs is 0, newExpiry stays null (permanent)

        // Update key as used
        await prisma.key.update({
            where: { id: key.id },
            data: {
                used: true,
                usedById: userId,
                usedAt: new Date(),
            }
        });

        // Update user to premium
        await prisma.user.update({
            where: { id: userId },
            data: {
                plan: 'PREMIUM',
                premiumExpiry: newExpiry,
            }
        });

        logger.premium('CLAIM', userId, null, key.duration);

        return {
            success: true,
            duration: key.duration,
            expiry: newExpiry,
            isPermanent: durationMs === 0,
        };

    } catch (error) {
        logger.error(`Key claim failed: ${error.message}`, 'key');
        return { success: false, error: 'database_error' };
    }
}

/**
 * Get unused keys created by a user
 * @param {string} userId - Creator user ID
 */
async function getUnusedKeys(userId) {
    return await prisma.key.findMany({
        where: {
            createdById: userId,
            used: false,
        },
        orderBy: { createdAt: 'desc' }
    });
}

/**
 * Get all unused keys (admin)
 */
async function getAllUnusedKeys() {
    return await prisma.key.findMany({
        where: { used: false },
        orderBy: { createdAt: 'desc' }
    });
}

/**
 * Delete a key
 * @param {string} keyId - Key ID
 */
async function deleteKey(keyId) {
    try {
        await prisma.key.delete({
            where: { id: keyId }
        });
        return true;
    } catch {
        return false;
    }
}

/**
 * Get key statistics
 */
async function getKeyStats() {
    const [total, used, unused] = await Promise.all([
        prisma.key.count(),
        prisma.key.count({ where: { used: true } }),
        prisma.key.count({ where: { used: false } }),
    ]);

    return { total, used, unused };
}

module.exports = {
    generateKey,
    claimKey,
    getUnusedKeys,
    getAllUnusedKeys,
    deleteKey,
    getKeyStats,
};
