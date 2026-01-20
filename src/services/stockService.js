// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Stock Service
// Restock and inventory management
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const logger = require('../utils/logger');
const { parseRestockBuffer, removeDuplicates } = require('../utils/fileParser');

/**
 * Restock a service with new accounts
 * @param {string} serviceName - Normalized service name
 * @param {string} displayName - Display name
 * @param {string} planType - FREE, PREMIUM, or BOOSTER
 * @param {string[]} accounts - Array of account strings
 * @param {string} addedBy - User ID who added
 * @returns {Promise<{success: boolean, added: number, duplicates: number, total: number}>}
 */
async function restockService(serviceName, displayName, planType, accounts, addedBy) {
    try {
        // Create or get service
        let service = await prisma.service.findUnique({
            where: { name: serviceName }
        });

        if (!service) {
            service = await prisma.service.create({
                data: {
                    name: serviceName,
                    displayName: displayName,
                    planType: planType,
                }
            });
        }

        // Get existing accounts for this service
        const existingAccounts = await prisma.account.findMany({
            where: { serviceId: service.id },
            select: { data: true }
        });

        const existingData = existingAccounts.map(a => a.data);
        const { unique, duplicates } = removeDuplicates(existingData, accounts);

        if (unique.length === 0) {
            return {
                success: true,
                added: 0,
                duplicates: duplicates,
                total: existingAccounts.length,
            };
        }

        // Insert new accounts
        await prisma.account.createMany({
            data: unique.map(data => ({
                data,
                serviceId: service.id,
                addedBy,
            }))
        });

        // Log restock
        await prisma.restockLog.create({
            data: {
                serviceName: displayName,
                planType,
                quantity: unique.length,
                duplicates,
                addedById: addedBy,
            }
        });

        const total = await prisma.account.count({
            where: { serviceId: service.id, used: false }
        });

        logger.restock(addedBy, displayName, unique.length, planType);

        return {
            success: true,
            added: unique.length,
            duplicates,
            total,
        };

    } catch (error) {
        logger.error(`Restock failed: ${error.message}`, 'stock');
        return { success: false, error: error.message };
    }
}

/**
 * Process a restock file attachment
 * @param {Buffer} buffer - File buffer
 * @param {string} filename - Original filename
 * @param {string} planType - Plan type
 * @param {string} addedBy - User ID
 */
async function processRestockFile(buffer, filename, planType, addedBy) {
    const parsed = parseRestockBuffer(buffer, filename);

    if (parsed.accounts.length === 0) {
        return { success: false, error: 'no_accounts' };
    }

    return await restockService(
        parsed.serviceName,
        parsed.displayName,
        planType,
        parsed.accounts,
        addedBy
    );
}

/**
 * Get all services with stock counts
 */
async function getAllServicesWithStock() {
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
            { displayName: 'asc' }
        ]
    });
}

/**
 * Get restock history
 * @param {number} limit - Max results
 */
async function getRestockHistory(limit = 20) {
    return await prisma.restockLog.findMany({
        orderBy: { timestamp: 'desc' },
        take: limit,
    });
}

/**
 * Delete a service and all its accounts
 * @param {string} serviceName - Service name
 */
async function deleteService(serviceName) {
    const service = await prisma.service.findUnique({
        where: { name: serviceName }
    });

    if (!service) return false;

    await prisma.account.deleteMany({
        where: { serviceId: service.id }
    });

    await prisma.service.delete({
        where: { id: service.id }
    });

    return true;
}

/**
 * Toggle service active status
 */
async function toggleService(serviceName, isActive) {
    return await prisma.service.update({
        where: { name: serviceName },
        data: { isActive }
    });
}

/**
 * Get service by name
 */
async function getServiceByName(serviceName) {
    return await prisma.service.findUnique({
        where: { name: serviceName }
    });
}

/**
 * Create a new service
 */
async function createService(name, displayName, planType) {
    return await prisma.service.create({
        data: {
            name,
            displayName,
            planType,
        }
    });
}

/**
 * Restock accounts to a service by ID
 */
async function restockAccounts(serviceId, accounts, addedBy) {
    try {
        // Get existing accounts for this service
        const existingAccounts = await prisma.account.findMany({
            where: { serviceId },
            select: { data: true }
        });

        const existingData = new Set(existingAccounts.map(a => a.data.toLowerCase()));
        const uniqueAccounts = accounts.filter(acc => !existingData.has(acc.toLowerCase()));

        if (uniqueAccounts.length === 0) {
            return { added: 0, duplicates: accounts.length };
        }

        // Insert new accounts
        await prisma.account.createMany({
            data: uniqueAccounts.map(data => ({
                data,
                serviceId,
                addedBy,
            }))
        });

        return {
            added: uniqueAccounts.length,
            duplicates: accounts.length - uniqueAccounts.length
        };

    } catch (error) {
        logger.error(`Restock accounts failed: ${error.message}`, 'stock');
        throw error;
    }
}

module.exports = {
    restockService,
    processRestockFile,
    getAllServicesWithStock,
    getRestockHistory,
    deleteService,
    toggleService,
    getServiceByName,
    createService,
    restockAccounts,
};
