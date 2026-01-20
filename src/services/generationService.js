// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Generation Service
// Account generation operations
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const logger = require('../utils/logger');

/**
 * Get available services for a plan type
 * @param {string} planType - FREE, PREMIUM, or BOOSTER
 * @returns {Promise<Array>}
 */
async function getServicesForPlan(planType) {
    const planHierarchy = {
        FREE: ['FREE'],
        PREMIUM: ['FREE', 'PREMIUM'],
        BOOSTER: ['FREE', 'PREMIUM', 'BOOSTER'],
    };

    const allowedPlans = planHierarchy[planType] || ['FREE'];

    return await prisma.service.findMany({
        where: {
            planType: { in: allowedPlans },
            isActive: true,
        },
        include: {
            _count: {
                select: {
                    accounts: {
                        where: { used: false }
                    }
                }
            }
        },
        orderBy: { name: 'asc' }
    });
}

/**
 * Get a service by name
 * @param {string} serviceName - Normalized service name
 */
async function getServiceByName(serviceName) {
    return await prisma.service.findUnique({
        where: { name: serviceName },
        include: {
            _count: {
                select: {
                    accounts: { where: { used: false } }
                }
            }
        }
    });
}

/**
 * Generate an account for a user
 * @param {string} userId - User ID
 * @param {string} serviceName - Service name
 * @param {string} userPlan - User's current plan
 * @returns {Promise<{success: boolean, account?: string, remaining?: number, error?: string}>}
 */
async function generateAccount(userId, serviceName, userPlan) {
    try {
        // Get service
        const service = await prisma.service.findUnique({
            where: { name: serviceName },
        });

        if (!service) {
            return { success: false, error: 'service_not_found' };
        }

        // Check plan access
        const planHierarchy = { FREE: 1, PREMIUM: 2, BOOSTER: 2 };
        if ((planHierarchy[userPlan] || 0) < (planHierarchy[service.planType] || 0)) {
            return { success: false, error: 'insufficient_plan' };
        }

        // Get an available account
        const account = await prisma.account.findFirst({
            where: {
                serviceId: service.id,
                used: false,
            },
            orderBy: { addedAt: 'asc' }, // FIFO
        });

        if (!account) {
            return { success: false, error: 'out_of_stock' };
        }

        // Mark account as used
        await prisma.account.update({
            where: { id: account.id },
            data: {
                used: true,
                usedBy: userId,
                usedAt: new Date(),
            }
        });

        // Log generation
        await prisma.generation.create({
            data: {
                userId,
                serviceId: service.id,
                serviceName: service.displayName,
                accountData: account.data,
            }
        });

        // Update user stats
        await prisma.user.update({
            where: { id: userId },
            data: {
                totalGenerations: { increment: 1 },
                lastGeneration: new Date(),
            }
        });

        // Get remaining count
        const remaining = await prisma.account.count({
            where: {
                serviceId: service.id,
                used: false,
            }
        });

        logger.generation(userId, service.displayName, true);

        return {
            success: true,
            account: account.data,
            serviceName: service.displayName,
            remaining,
        };

    } catch (error) {
        logger.error(`Generation failed: ${error.message}`, 'generation');
        return { success: false, error: 'database_error' };
    }
}

/**
 * Get stock summary
 */
async function getStockSummary() {
    return await prisma.service.findMany({
        where: { isActive: true },
        include: {
            _count: {
                select: {
                    accounts: { where: { used: false } }
                }
            }
        },
        orderBy: [
            { planType: 'asc' },
            { name: 'asc' }
        ]
    });
}

/**
 * Get total available accounts count
 */
async function getTotalStock() {
    return await prisma.account.count({
        where: { used: false }
    });
}

/**
 * Get user's generation history
 * @param {string} userId - User ID
 * @param {number} limit - Max results
 */
async function getUserGenerations(userId, limit = 10) {
    return await prisma.generation.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        take: limit,
    });
}

module.exports = {
    getServicesForPlan,
    getServiceByName,
    generateAccount,
    getStockSummary,
    getTotalStock,
    getUserGenerations,
};
