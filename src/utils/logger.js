// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Logger Utility
// Centralized logging with categories
// ═══════════════════════════════════════════════════════════════

const fs = require('fs-extra');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
fs.ensureDirSync(logsDir);

// Log levels
const LEVELS = {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
};

// Current log level (configurable)
const currentLevel = process.env.LOG_LEVEL ? LEVELS[process.env.LOG_LEVEL] : LEVELS.INFO;

// Color codes for console
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    dim: '\x1b[2m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
};

/**
 * Get formatted timestamp
 * @returns {string}
 */
function getTimestamp() {
    return new Date().toISOString();
}

/**
 * Get today's log file path
 * @param {string} category - Log category
 * @returns {string}
 */
function getLogFilePath(category = 'general') {
    const date = new Date().toISOString().split('T')[0];
    return path.join(logsDir, `${category}-${date}.log`);
}

/**
 * Write to log file
 * @param {string} message - Log message
 * @param {string} category - Log category
 */
async function writeToFile(message, category = 'general') {
    const filePath = getLogFilePath(category);
    const line = `${getTimestamp()} ${message}\n`;
    await fs.appendFile(filePath, line).catch(() => { });
}

/**
 * Log debug message
 */
function debug(message, category = 'general') {
    if (LEVELS.DEBUG >= currentLevel) {
        console.log(`${colors.dim}[DEBUG]${colors.reset} ${colors.cyan}[${category.toUpperCase()}]${colors.reset} ${message}`);
    }
}

/**
 * Log info message
 */
function info(message, category = 'general') {
    if (LEVELS.INFO >= currentLevel) {
        console.log(`${colors.green}[INFO]${colors.reset} ${colors.cyan}[${category.toUpperCase()}]${colors.reset} ${message}`);
        writeToFile(`[INFO] [${category.toUpperCase()}] ${message}`, category);
    }
}

/**
 * Log warning message
 */
function warn(message, category = 'general') {
    if (LEVELS.WARN >= currentLevel) {
        console.log(`${colors.yellow}[WARN]${colors.reset} ${colors.cyan}[${category.toUpperCase()}]${colors.reset} ${message}`);
        writeToFile(`[WARN] [${category.toUpperCase()}] ${message}`, category);
    }
}

/**
 * Log error message
 */
function error(message, category = 'general') {
    if (LEVELS.ERROR >= currentLevel) {
        console.log(`${colors.red}[ERROR]${colors.reset} ${colors.cyan}[${category.toUpperCase()}]${colors.reset} ${message}`);
        writeToFile(`[ERROR] [${category.toUpperCase()}] ${message}`, 'error');
    }
}

/**
 * Log command usage
 */
function command(userId, commandName, args = {}) {
    const argsStr = Object.keys(args).length ? JSON.stringify(args) : '';
    info(`User ${userId} executed /${commandName} ${argsStr}`, 'command');
}

/**
 * Log generation
 */
function generation(userId, serviceName, success = true) {
    const status = success ? 'SUCCESS' : 'FAILED';
    info(`[${status}] User ${userId} generated account from ${serviceName}`, 'generation');
}

/**
 * Log restock
 */
function restock(userId, serviceName, quantity, planType) {
    info(`User ${userId} restocked ${quantity} accounts to ${serviceName} (${planType})`, 'restock');
}

/**
 * Log moderation action
 */
function moderation(moderatorId, action, targetId, reason = '') {
    info(`${action}: Moderator ${moderatorId} -> Target ${targetId} | Reason: ${reason || 'N/A'}`, 'moderation');
}

/**
 * Log premium action
 */
function premium(action, userId, targetId = null, duration = null) {
    if (targetId) {
        info(`${action}: ${userId} -> ${targetId} | Duration: ${duration || 'N/A'}`, 'premium');
    } else {
        info(`${action}: ${userId} | Duration: ${duration || 'N/A'}`, 'premium');
    }
}

/**
 * Log boost event
 */
function boost(userId, event) {
    info(`Boost ${event}: User ${userId}`, 'boost');
}

module.exports = {
    debug,
    info,
    warn,
    error,
    command,
    generation,
    restock,
    moderation,
    premium,
    boost,
};
