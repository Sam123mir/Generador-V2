// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Duration Parser Utility
// Parse and format time durations
// ═══════════════════════════════════════════════════════════════

const ms = require('ms');

/**
 * Duration presets in milliseconds
 */
const PRESETS = {
    '1s': 1000,
    '1m': 60 * 1000,
    '5m': 5 * 60 * 1000,
    '10m': 10 * 60 * 1000,
    '30m': 30 * 60 * 1000,
    '1h': 60 * 60 * 1000,
    '6h': 6 * 60 * 60 * 1000,
    '12h': 12 * 60 * 60 * 1000,
    '1d': 24 * 60 * 60 * 1000,
    '3d': 3 * 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '14d': 14 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
    '1mo': 30 * 24 * 60 * 60 * 1000,
    '3mo': 90 * 24 * 60 * 60 * 1000,
    '6mo': 180 * 24 * 60 * 60 * 1000,
    '1a': 365 * 24 * 60 * 60 * 1000,
    '1y': 365 * 24 * 60 * 60 * 1000,
    'permanent': 0,
    'permanente': 0,
    'forever': 0,
    'lifetime': 0,
};

/**
 * Parse duration string to milliseconds
 * Supports: 1s, 5m, 1h, 1d, 7d, 30d, 1mo, 1a/1y, permanent
 * @param {string} duration - Duration string
 * @returns {number|null} Duration in milliseconds (0 for permanent, null for invalid)
 */
function parseDuration(duration) {
    if (!duration) return null;

    const normalized = duration.toLowerCase().trim();

    // Check presets first
    if (PRESETS.hasOwnProperty(normalized)) {
        return PRESETS[normalized];
    }

    // Try ms library for complex formats
    try {
        const result = ms(normalized);
        if (typeof result === 'number' && result > 0) {
            return result;
        }
    } catch (e) {
        // Ignore parsing errors
    }

    // Try manual parsing for Spanish formats
    const spanishPatterns = [
        { regex: /^(\d+)\s*segundo?s?$/i, multiplier: 1000 },
        { regex: /^(\d+)\s*minuto?s?$/i, multiplier: 60 * 1000 },
        { regex: /^(\d+)\s*hora?s?$/i, multiplier: 60 * 60 * 1000 },
        { regex: /^(\d+)\s*d[ií]a?s?$/i, multiplier: 24 * 60 * 60 * 1000 },
        { regex: /^(\d+)\s*semana?s?$/i, multiplier: 7 * 24 * 60 * 60 * 1000 },
        { regex: /^(\d+)\s*mes(es)?$/i, multiplier: 30 * 24 * 60 * 60 * 1000 },
        { regex: /^(\d+)\s*a[ñn]o?s?$/i, multiplier: 365 * 24 * 60 * 60 * 1000 },
    ];

    for (const pattern of spanishPatterns) {
        const match = normalized.match(pattern.regex);
        if (match) {
            return parseInt(match[1]) * pattern.multiplier;
        }
    }

    return null;
}

/**
 * Format milliseconds to human readable string (Spanish)
 * @param {number} milliseconds - Duration in milliseconds
 * @returns {string}
 */
function formatDuration(milliseconds) {
    if (milliseconds === 0) return 'Permanente';
    if (!milliseconds || milliseconds < 0) return 'Inválido';

    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    const months = Math.floor(days / 30);
    const years = Math.floor(days / 365);

    if (years > 0) {
        return `${years} año${years !== 1 ? 's' : ''}`;
    }
    if (months > 0) {
        return `${months} mes${months !== 1 ? 'es' : ''}`;
    }
    if (days > 0) {
        return `${days} día${days !== 1 ? 's' : ''}`;
    }
    if (hours > 0) {
        return `${hours} hora${hours !== 1 ? 's' : ''}`;
    }
    if (minutes > 0) {
        return `${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    }
    return `${seconds} segundo${seconds !== 1 ? 's' : ''}`;
}

/**
 * Calculate expiry date from duration
 * @param {number} durationMs - Duration in milliseconds
 * @returns {Date|null} Expiry date or null for permanent
 */
function calculateExpiry(durationMs) {
    if (durationMs === 0) return null; // Permanent
    return new Date(Date.now() + durationMs);
}

/**
 * Check if duration is permanent
 * @param {string|number} duration - Duration string or milliseconds
 * @returns {boolean}
 */
function isPermanent(duration) {
    if (typeof duration === 'number') {
        return duration === 0;
    }
    const ms = parseDuration(duration);
    return ms === 0;
}

/**
 * Get available duration choices for slash commands
 * @returns {Array<{name: string, value: string}>}
 */
function getDurationChoices() {
    return [
        { name: '1 Hora', value: '1h' },
        { name: '1 Día', value: '1d' },
        { name: '3 Días', value: '3d' },
        { name: '7 Días', value: '7d' },
        { name: '14 Días', value: '14d' },
        { name: '30 Días', value: '30d' },
        { name: '3 Meses', value: '3mo' },
        { name: '6 Meses', value: '6mo' },
        { name: '1 Año', value: '1a' },
        { name: 'Permanente', value: 'permanent' },
    ];
}

module.exports = {
    parseDuration,
    formatDuration,
    calculateExpiry,
    isPermanent,
    getDurationChoices,
    PRESETS,
};
