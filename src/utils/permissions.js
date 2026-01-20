// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Permissions Utility
// ACL and permission checking system
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const config = require('../config/config');

/**
 * Check if user is a bot owner (database ACL)
 * @param {string} userId - Discord user ID
 * @returns {Promise<boolean>}
 */
async function isOwner(userId) {
    const owner = await prisma.owner.findUnique({
        where: { id: userId }
    });
    return !!owner;
}

/**
 * Check if user has admin role
 * @param {GuildMember} member - Discord guild member
 * @returns {boolean}
 */
function isAdmin(member) {
    if (!member) return false;
    return member.roles.cache.has(config.roles.admin) ||
        member.roles.cache.has(config.roles.dev) ||
        member.roles.cache.has(config.roles.owner) ||
        member.permissions.has('Administrator');
}

/**
 * Check if user has staff role (admin, dev, or owner)
 * @param {GuildMember} member - Discord guild member
 * @returns {boolean}
 */
function isStaff(member) {
    if (!member) return false;
    return member.roles.cache.has(config.roles.admin) ||
        member.roles.cache.has(config.roles.dev) ||
        member.roles.cache.has(config.roles.owner);
}

/**
 * Check if user has premium plan
 * @param {Object} userData - User data from database
 * @returns {boolean}
 */
function isPremium(userData) {
    if (!userData) return false;
    if (userData.plan === 'PREMIUM') {
        // Check if premium has expired
        if (userData.premiumExpiry && new Date(userData.premiumExpiry) < new Date()) {
            return false;
        }
        return true;
    }
    return false;
}

/**
 * Check if user is a booster
 * @param {GuildMember} member - Discord guild member
 * @returns {boolean}
 */
function isBooster(member) {
    if (!member) return false;
    return member.premiumSince !== null;
}

/**
 * Check if user is registered in the system
 * @param {string} userId - Discord user ID
 * @returns {Promise<boolean>}
 */
async function isRegistered(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId }
    });
    return !!user;
}

/**
 * Check if user is banned
 * @param {string} userId - Discord user ID
 * @returns {Promise<boolean>}
 */
async function isBanned(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { isBanned: true, isScammer: true }
    });
    return user?.isBanned || user?.isScammer || false;
}

/**
 * Check if user is marked as scammer
 * @param {string} userId - Discord user ID
 * @returns {Promise<boolean>}
 */
async function isScammer(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { isScammer: true }
    });
    return user?.isScammer || false;
}

/**
 * Get user's current plan
 * @param {string} userId - Discord user ID
 * @returns {Promise<string>}
 */
async function getUserPlan(userId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { plan: true, premiumExpiry: true }
    });

    if (!user) return null;

    // Check if premium expired
    if (user.plan === 'PREMIUM' && user.premiumExpiry && new Date(user.premiumExpiry) < new Date()) {
        // Update user to FREE plan
        await prisma.user.update({
            where: { id: userId },
            data: { plan: 'FREE', premiumExpiry: null }
        });
        return 'FREE';
    }

    return user.plan;
}

/**
 * Check if user has access to a specific plan tier
 * @param {string} userPlan - User's current plan
 * @param {string} requiredPlan - Required plan for access
 * @returns {boolean}
 */
function hasAccessTo(userPlan, requiredPlan) {
    const hierarchy = { FREE: 1, PREMIUM: 2, BOOSTER: 2 }; // Premium and Booster are same level
    return (hierarchy[userPlan] || 0) >= (hierarchy[requiredPlan] || 0);
}

/**
 * Middleware to check registration before command execution
 * @param {Interaction} interaction - Discord interaction
 * @returns {Promise<Object|null>} User data or null if not registered
 */
async function requireRegistration(interaction) {
    const userData = await prisma.user.findUnique({
        where: { id: interaction.user.id }
    });

    if (!userData) {
        return null;
    }

    // Check if banned/scammer
    if (userData.isBanned || userData.isScammer) {
        return { blocked: true, reason: userData.isScammer ? 'scammer' : 'banned' };
    }

    return userData;
}

module.exports = {
    isOwner,
    isAdmin,
    isStaff,
    isPremium,
    isBooster,
    isRegistered,
    isBanned,
    isScammer,
    getUserPlan,
    hasAccessTo,
    requireRegistration,
};
