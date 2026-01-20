// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - File Parser Utility
// Parse restock files (txt, csv)
// ═══════════════════════════════════════════════════════════════

const fs = require('fs-extra');
const path = require('path');

/**
 * Parse service name from filename
 * Examples:
 * - netflix-cuentas.txt -> Netflix
 * - vix_premium_accounts.csv -> Vix Premium
 * - spotify 2024.txt -> Spotify
 * @param {string} filename - Original filename
 * @returns {string} Normalized service name
 */
function parseServiceName(filename) {
    // Remove extension
    let name = path.basename(filename, path.extname(filename));

    // Remove common suffixes
    const suffixes = ['cuentas', 'accounts', 'premium', 'free', 'accesos', 'logins', 'combos', 'combo', 'hits'];
    for (const suffix of suffixes) {
        const regex = new RegExp(`[-_\\s]?${suffix}[-_\\s]?`, 'gi');
        name = name.replace(regex, ' ');
    }

    // Remove numbers and dates
    name = name.replace(/\d{4}/g, ''); // Remove years
    name = name.replace(/\d+/g, '');   // Remove numbers

    // Replace separators with spaces
    name = name.replace(/[-_]+/g, ' ');

    // Clean up whitespace
    name = name.replace(/\s+/g, ' ').trim();

    // Capitalize each word
    name = name.split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');

    return name || 'Unknown Service';
}

/**
 * Normalize service name for database storage
 * @param {string} name - Display name
 * @returns {string} Normalized lowercase key
 */
function normalizeServiceName(name) {
    return name.toLowerCase().replace(/\s+/g, '-');
}

/**
 * Parse accounts from file content
 * Handles various formats:
 * - email:password
 * - email:password:extra
 * - email|password
 * - email password
 * @param {string} content - File content
 * @returns {string[]} Array of account strings
 */
function parseAccounts(content) {
    const accounts = [];
    const internalSet = new Set();
    const lines = content.split(/\r?\n/);

    for (let line of lines) {
        line = line.trim();

        // Skip empty lines and comments
        if (!line || line.startsWith('#') || line.startsWith('//')) {
            continue;
        }

        // Normalize separators to colon
        let normalized = line;

        // Handle pipe separator
        if (line.includes('|') && !line.includes(':')) {
            normalized = line.replace(/\|/g, ':');
        }

        // Handle space separator (only if no other separator)
        if (line.includes(' ') && !line.includes(':') && !line.includes('|')) {
            const parts = line.split(/\s+/, 2);
            if (parts.length >= 2) {
                normalized = parts.join(':');
            }
        }

        // Validate format (should have at least email:password)
        if (normalized.includes(':')) {
            // Check for valid email-like format or username
            const emailPart = normalized.split(':')[0];
            if (emailPart.includes('@') || emailPart.length >= 3) {
                // Internal duplicate check (case-insensitive)
                const lower = normalized.toLowerCase();
                if (!internalSet.has(lower)) {
                    accounts.push(normalized);
                    internalSet.add(lower);
                }
            }
        }
    }

    return accounts;
}

/**
 * Read and parse a restock file
 * @param {string} filePath - Path to the file
 * @returns {Promise<{accounts: string[], serviceName: string, displayName: string}>}
 */
async function parseRestockFile(filePath) {
    const content = await fs.readFile(filePath, 'utf-8');
    const accounts = parseAccounts(content);
    const displayName = parseServiceName(path.basename(filePath));
    const serviceName = normalizeServiceName(displayName);

    return {
        accounts,
        serviceName,
        displayName,
    };
}

/**
 * Parse buffer from Discord attachment
 * @param {Buffer} buffer - File buffer
 * @param {string} filename - Original filename
 * @returns {{accounts: string[], serviceName: string, displayName: string}}
 */
function parseRestockBuffer(buffer, filename) {
    const content = buffer.toString('utf-8');
    const accounts = parseAccounts(content);
    const displayName = parseServiceName(filename);
    const serviceName = normalizeServiceName(displayName);

    return {
        accounts,
        serviceName,
        displayName,
    };
}

/**
 * Remove duplicate accounts
 * @param {string[]} existing - Existing accounts in DB
 * @param {string[]} newAccounts - New accounts to add
 * @returns {{unique: string[], duplicates: number}}
 */
function removeDuplicates(existing, newAccounts) {
    const existingSet = new Set(existing.map(a => a.toLowerCase()));
    const unique = [];
    let duplicates = 0;

    for (const account of newAccounts) {
        if (!existingSet.has(account.toLowerCase())) {
            unique.push(account);
            existingSet.add(account.toLowerCase());
        } else {
            duplicates++;
        }
    }

    return { unique, duplicates };
}

/**
 * Parse accounts from file content (alias for compatibility)
 * @param {string} content - File content
 * @param {string} filename - Original filename (optional)
 * @returns {{accounts: string[], serviceName: string, displayName: string}}
 */
function parseAccountFile(content, filename = 'accounts.txt') {
    const accounts = parseAccounts(content);
    const displayName = parseServiceName(filename);
    const serviceName = normalizeServiceName(displayName);

    return {
        accounts,
        serviceName,
        displayName,
    };
}

module.exports = {
    parseServiceName,
    normalizeServiceName,
    parseAccounts,
    parseRestockFile,
    parseRestockBuffer,
    removeDuplicates,
    parseAccountFile,
};
