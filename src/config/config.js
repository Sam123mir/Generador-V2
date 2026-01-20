// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Configuration Module
// Centralized bot configuration
// ═══════════════════════════════════════════════════════════════

require('dotenv').config();

module.exports = {
    // ═══════════════════════════════════════════════════════════
    // Bot Identity
    // ═══════════════════════════════════════════════════════════
    bot: {
        name: 'SYNTH-GEN',
        version: '1.0.0',
        description: 'Professional Account Generator Bot',
        token: process.env.DISCORD_TOKEN,
        clientId: process.env.CLIENT_ID,
        guildId: process.env.GUILD_ID,
    },

    // ═══════════════════════════════════════════════════════════
    // Channels Configuration
    // ═══════════════════════════════════════════════════════════
    channels: {
        genFree: process.env.CHANNEL_GEN_FREE,
        genPremium: process.env.CHANNEL_GEN_PREMIUM,
        genBooster: process.env.CHANNEL_GEN_BOOSTER,
        restock: process.env.CHANNEL_RESTOCK,
        logs: process.env.CHANNEL_LOGS,
        moderation: process.env.CHANNEL_MODERATION,
        welcome: process.env.CHANNEL_WELCOME,
    },

    // ═══════════════════════════════════════════════════════════
    // Roles Configuration
    // ═══════════════════════════════════════════════════════════
    roles: {
        owner: process.env.ROLE_OWNER,
        dev: process.env.ROLE_DEV,
        admin: process.env.ROLE_ADMIN,
        premium: process.env.ROLE_PREMIUM,
        booster: process.env.ROLE_BOOSTER,
        free: process.env.ROLE_FREE,
        verified: process.env.ROLE_VERIFIED,
        unverified: process.env.ROLE_UNVERIFIED,
        restockPing: process.env.ROLE_RESTOCK_PING,
    },

    // ═══════════════════════════════════════════════════════════
    // Cooldowns (in milliseconds)
    // ═══════════════════════════════════════════════════════════
    cooldowns: {
        free: (parseInt(process.env.COOLDOWN_FREE) || 60) * 1000,
        premium: (parseInt(process.env.COOLDOWN_PREMIUM) || 30) * 1000,
        booster: (parseInt(process.env.COOLDOWN_BOOSTER) || 30) * 1000,
    },

    // ═══════════════════════════════════════════════════════════
    // Anti-Abuse Settings
    // ═══════════════════════════════════════════════════════════
    antiAbuse: {
        maxWarnings: parseInt(process.env.MAX_WARNINGS_BEFORE_BAN) || 3,
        boostAbuseWarnings: parseInt(process.env.BOOST_ABUSE_WARNINGS_BEFORE_BAN) || 2,
    },

    // ═══════════════════════════════════════════════════════════
    // Colors for Embeds
    // ═══════════════════════════════════════════════════════════
    colors: {
        primary: 0x5865F2,      // Discord Blurple
        success: 0x57F287,      // Green
        error: 0xED4245,        // Red
        warning: 0xFEE75C,      // Yellow
        info: 0x5865F2,         // Blue
        premium: 0xFFD700,      // Gold
        booster: 0xF47FFF,      // Pink (Nitro)
        free: 0x99AAB5,         // Gray
        moderation: 0xE67E22,   // Orange
    },

    // ═══════════════════════════════════════════════════════════
    // Plan Types
    // ═══════════════════════════════════════════════════════════
    plans: {
        FREE: 'FREE',
        PREMIUM: 'PREMIUM',
        BOOSTER: 'BOOSTER',
    },

    // ═══════════════════════════════════════════════════════════
    // Duration Parsing Map
    // ═══════════════════════════════════════════════════════════
    durations: {
        '1s': 1000,
        '1m': 60 * 1000,
        '1h': 60 * 60 * 1000,
        '1d': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000,
        '1mo': 30 * 24 * 60 * 60 * 1000,
        '1a': 365 * 24 * 60 * 60 * 1000,
        '1y': 365 * 24 * 60 * 60 * 1000,
        'permanent': 0,
        'permanente': 0,
    },
};
