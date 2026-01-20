// ═══════════════════════════════════════════════════════════════════════════
// ███████╗██╗   ██╗███╗   ██╗████████╗██╗  ██╗     ██████╗ ███████╗███╗   ██╗
// ██╔════╝╚██╗ ██╔╝████╗  ██║╚══██╔══╝██║  ██║    ██╔════╝ ██╔════╝████╗  ██║
// ███████╗ ╚████╔╝ ██╔██╗ ██║   ██║   ███████║    ██║  ███╗█████╗  ██╔██╗ ██║
// ╚════██║  ╚██╔╝  ██║╚██╗██║   ██║   ██╔══██║    ██║   ██║██╔══╝  ██║╚██╗██║
// ███████║   ██║   ██║ ╚████║   ██║   ██║  ██║    ╚██████╔╝███████╗██║ ╚████║
// ╚══════╝   ╚═╝   ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝     ╚═════╝ ╚══════╝╚═╝  ╚═══╝
// ═══════════════════════════════════════════════════════════════════════════
// ENTERPRISE EMBED BUILDER - Professional Grade UI System
// ═══════════════════════════════════════════════════════════════════════════

const { EmbedBuilder, AttachmentBuilder } = require('discord.js');
const config = require('../config/config');

// ═══════════════════════════════════════════════════════════════════════════
// DESIGN SYSTEM - Enterprise Color Palette & Icons
// ═══════════════════════════════════════════════════════════════════════════

const DESIGN = {
    colors: {
        // Primary Gradient Colors
        primary: 0x5865F2,      // Discord Blurple
        secondary: 0x7289DA,    // Discord Light
        accent: 0x00D9FF,       // Cyan Neon

        // Status Colors
        success: 0x00FF88,      // Neon Green
        error: 0xFF3366,        // Neon Red
        warning: 0xFFAA00,      // Golden Orange
        info: 0x00AAFF,         // Sky Blue

        // Plan Colors
        free: 0x9CA3AF,         // Cool Gray
        premium: 0xFFD700,      // Pure Gold
        booster: 0xFF73FA,      // Hot Pink
        owner: 0xFF0000,        // Red Power

        // Special
        generation: 0x00FF88,   // Mint Success
        moderation: 0xFF6B6B,   // Coral Red
        announcement: 0x5865F2, // Blurple
        giveaway: 0xFFD700,     // Gold
    },

    icons: {
        // Status Icons
        success: '<:success:✅>',
        error: '<:error:❌>',
        warning: '<:warning:⚠️>',
        info: '<:info:ℹ️>',
        loading: '⏳',

        // Feature Icons
        gen: '🎮',
        premium: '👑',
        booster: '💎',
        free: '🆓',
        stock: '📦',
        key: '🔑',
        user: '👤',
        stats: '📊',
        time: '⏰',
        gift: '🎁',
        rocket: '🚀',
        fire: '🔥',
        star: '⭐',
        trophy: '🏆',
        shield: '🛡️',
        lock: '🔒',
        unlock: '🔓',
        check: '✓',
        cross: '✗',
    },

    // ASCII Art Separators
    separators: {
        thin: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
        thick: '═══════════════════════════════════',
        dots: '• • • • • • • • • • • • • • • • • •',
        wave: '〰️〰️〰️〰️〰️〰️〰️〰️〰️〰️〰️〰️',
        gradient: '▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰▰',
    },

    // Progress Bar Components
    progress: {
        full: '█',
        empty: '░',
        half: '▓',
    },
};

// ═══════════════════════════════════════════════════════════════════════════
// BASE EMBED FACTORY
// ═══════════════════════════════════════════════════════════════════════════

function createEmbed(options = {}) {
    const embed = new EmbedBuilder()
        .setColor(options.color || DESIGN.colors.primary);

    if (options.title) embed.setTitle(options.title);
    if (options.description) embed.setDescription(options.description);
    if (options.thumbnail) embed.setThumbnail(options.thumbnail);
    if (options.image) embed.setImage(options.image);
    if (options.url) embed.setURL(options.url);

    if (options.author) {
        embed.setAuthor({
            name: options.author.name || config.bot.name,
            iconURL: options.author.iconURL,
            url: options.author.url,
        });
    }

    if (options.fields && options.fields.length > 0) {
        embed.addFields(options.fields);
    }

    if (options.footer) {
        embed.setFooter({
            text: options.footer.text || `${config.bot.name} • Enterprise Edition`,
            iconURL: options.footer.iconURL,
        });
    } else if (!options.noFooter) {
        embed.setFooter({ text: `${config.bot.name} • Enterprise Edition` });
    }

    if (options.timestamp !== false) {
        embed.setTimestamp();
    }

    return embed;
}

// ═══════════════════════════════════════════════════════════════════════════
// STATUS EMBEDS
// ═══════════════════════════════════════════════════════════════════════════

function successEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.success,
        title: `✅ ${title}`,
        description: `${description}\n\n${DESIGN.separators.gradient}`,
    });
}

function errorEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.error,
        title: `❌ ${title}`,
        description: `${description}\n\n${DESIGN.separators.thin}`,
    });
}

function warningEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.warning,
        title: `⚠️ ${title}`,
        description: `${description}\n\n${DESIGN.separators.dots}`,
    });
}

function infoEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.info,
        title: `ℹ️ ${title}`,
        description,
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// PREMIUM TIER EMBEDS
// ═══════════════════════════════════════════════════════════════════════════

function premiumEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.premium,
        title: `👑 ${title}`,
        description:
            `${DESIGN.separators.gradient}\n\n` +
            `${description}\n\n` +
            `${DESIGN.separators.gradient}`,
        footer: { text: `${config.bot.name} • Premium Experience ⭐` },
    });
}

function boosterEmbed(title, description) {
    return createEmbed({
        color: DESIGN.colors.booster,
        title: `💎 ${title}`,
        description:
            `${DESIGN.separators.gradient}\n\n` +
            `${description}\n\n` +
            `${DESIGN.separators.gradient}`,
        footer: { text: `${config.bot.name} • Booster Exclusive 💎` },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// GENERATION EMBEDS - Mobile Optimized
// ═══════════════════════════════════════════════════════════════════════════

function generationEmbed(serviceName, accountData, remaining, planType = 'FREE') {
    // Parse account:pass format
    let email = accountData;
    let password = '';

    if (accountData.includes(':')) {
        const parts = accountData.split(':');
        email = parts[0];
        password = parts.slice(1).join(':');
    }

    const planColors = {
        FREE: DESIGN.colors.success,
        PREMIUM: DESIGN.colors.premium,
        BOOSTER: DESIGN.colors.booster,
    };

    const planEmojis = {
        FREE: '🎮',
        PREMIUM: '👑',
        BOOSTER: '💎',
    };

    return createEmbed({
        color: planColors[planType] || DESIGN.colors.success,
        title: `${planEmojis[planType] || '🎮'} ¡Cuenta Generada Exitosamente!`,
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;32m║\u001b[0m       \u001b[1;36m⚡ SYNTH-GEN DELIVERY ⚡\u001b[0m       \u001b[1;32m║\u001b[0m\n` +
            `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> 🎮 **Servicio:** \`${serviceName}\`\n\n` +
            `${DESIGN.separators.thin}\n\n` +
            `📧 **USUARIO / EMAIL**\n` +
            `\`\`\`\n${email}\n\`\`\`\n` +
            `🔑 **CONTRASEÑA**\n` +
            `\`\`\`\n${password}\n\`\`\`\n` +
            `${DESIGN.separators.thin}\n\n` +
            `💡 **Tip:** *Mantén presionado para copiar en móvil*`,
        fields: [
            {
                name: '📦 Stock',
                value: `\`${remaining}\``,
                inline: true
            },
            {
                name: '⏰ Hora',
                value: `<t:${Math.floor(Date.now() / 1000)}:t>`,
                inline: true
            },
            {
                name: '📋 Plan',
                value: `\`${planType}\``,
                inline: true
            },
        ],
        footer: {
            text: `${config.bot.name} • ¡Disfruta tu cuenta! 🚀`,
        },
    });
}

/**
 * Public generation announcement - Shows in channel
 */
function generationAnnouncementEmbed(user, serviceName, guild, planType = 'FREE') {
    const planColors = {
        FREE: DESIGN.colors.free,
        PREMIUM: DESIGN.colors.premium,
        BOOSTER: DESIGN.colors.booster,
    };

    const planEmojis = {
        FREE: '🎮',
        PREMIUM: '👑',
        BOOSTER: '💎',
    };

    return createEmbed({
        color: planColors[planType] || DESIGN.colors.primary,
        author: {
            name: guild?.name || config.bot.name,
            iconURL: guild?.iconURL({ dynamic: true, size: 128 }),
        },
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;33m⚡ NUEVA GENERACIÓN ⚡\u001b[0m\n` +
            `\`\`\`\n` +
            `> ${planEmojis[planType]} ${user} acaba de generar\n` +
            `> una cuenta de **${serviceName}**\n\n` +
            `${DESIGN.separators.dots}`,
        thumbnail: user.displayAvatarURL({ dynamic: true, size: 128 }),
        fields: [
            {
                name: '👤 Usuario',
                value: `\`${user.username}\``,
                inline: true
            },
            {
                name: '🎮 Servicio',
                value: `\`${serviceName}\``,
                inline: true
            },
            {
                name: '📋 Tipo',
                value: `\`${planType}\``,
                inline: true
            },
        ],
        footer: {
            text: `${config.bot.name} • Usa /gen para generar`,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// PROFILE EMBED - Full Stats Dashboard
// ═══════════════════════════════════════════════════════════════════════════

function profileEmbed(user, userData, guild) {
    const planColors = {
        FREE: DESIGN.colors.free,
        PREMIUM: DESIGN.colors.premium,
        BOOSTER: DESIGN.colors.booster,
    };

    const planEmojis = {
        FREE: '🆓',
        PREMIUM: '👑',
        BOOSTER: '💎',
    };

    const planBadges = {
        FREE: '░░ FREE ░░',
        PREMIUM: '▓▓ PREMIUM ▓▓',
        BOOSTER: '██ BOOSTER ██',
    };

    // Build warning bar
    const maxWarnings = 3;
    const warningBar = DESIGN.progress.full.repeat(userData.warnings) +
        DESIGN.progress.empty.repeat(maxWarnings - userData.warnings);

    const fields = [
        {
            name: '🆔 ID de Usuario',
            value: `\`\`\`${user.id}\`\`\``,
            inline: false
        },
        {
            name: `${planEmojis[userData.plan]} Plan Activo`,
            value: `\`\`\`ansi\n\u001b[1;33m${planBadges[userData.plan]}\u001b[0m\n\`\`\``,
            inline: true
        },
        {
            name: '📊 Generaciones',
            value: `\`\`\`${userData.totalGenerations}\`\`\``,
            inline: true
        },
        {
            name: '⚠️ Advertencias',
            value: `\`\`\`${warningBar} ${userData.warnings}/${maxWarnings}\`\`\``,
            inline: false
        },
        {
            name: '📅 Miembro Desde',
            value: `<t:${Math.floor(new Date(userData.registeredAt).getTime() / 1000)}:D>`,
            inline: true
        },
    ];

    if (userData.plan === 'PREMIUM' && userData.premiumExpiry) {
        const expiryTimestamp = Math.floor(new Date(userData.premiumExpiry).getTime() / 1000);
        fields.push({
            name: '⏳ Premium Expira',
            value: `<t:${expiryTimestamp}:R>`,
            inline: true,
        });
    }

    if (userData.lastGeneration) {
        fields.push({
            name: '🕐 Última Generación',
            value: `<t:${Math.floor(new Date(userData.lastGeneration).getTime() / 1000)}:R>`,
            inline: true,
        });
    }

    if (userData.isBanned) {
        fields.push({
            name: '🚫 Estado',
            value: `\`\`\`diff\n- BANEADO\n\`\`\``,
            inline: false,
        });
    }

    if (userData.isScammer) {
        fields.push({
            name: '🚨 Alerta',
            value: `\`\`\`diff\n- ⚠️ MARCADO COMO ESTAFADOR ⚠️\n\`\`\``,
            inline: false,
        });
    }

    return createEmbed({
        color: planColors[userData.plan] || DESIGN.colors.primary,
        author: {
            name: `Perfil de ${user.username}`,
            iconURL: user.displayAvatarURL({ dynamic: true }),
        },
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;36m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;36m║\u001b[0m      \u001b[1;37m📊 PANEL DE ESTADÍSTICAS 📊\u001b[0m      \u001b[1;36m║\u001b[0m\n` +
            `\u001b[1;36m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\``,
        thumbnail: user.displayAvatarURL({ dynamic: true, size: 256 }),
        fields,
        footer: {
            text: `${config.bot.name} • Sistema de Perfiles`,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// RESTOCK NOTIFICATION
// ═══════════════════════════════════════════════════════════════════════════

function restockEmbed(serviceName, quantity, planType, author, guild) {
    const planColors = {
        FREE: DESIGN.colors.success,
        PREMIUM: DESIGN.colors.premium,
        BOOSTER: DESIGN.colors.booster,
    };

    return createEmbed({
        color: planColors[planType] || DESIGN.colors.success,
        author: {
            name: guild?.name || config.bot.name,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
        title: '📦 ¡NUEVO RESTOCK!',
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;32m║\u001b[0m    \u001b[1;33m🚀 STOCK ACTUALIZADO 🚀\u001b[0m    \u001b[1;32m║\u001b[0m\n` +
            `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> Se han añadido nuevas cuentas al inventario\n\n` +
            `${DESIGN.separators.gradient}`,
        fields: [
            {
                name: '🎮 Servicio',
                value: `\`\`\`${serviceName}\`\`\``,
                inline: true
            },
            {
                name: '📊 Cantidad',
                value: `\`\`\`diff\n+ ${quantity} cuentas\n\`\`\``,
                inline: true
            },
            {
                name: '📋 Tipo',
                value: `\`\`\`${planType}\`\`\``,
                inline: true
            },
            {
                name: '👤 Añadido por',
                value: `<@${author}>`,
                inline: false
            },
        ],
        footer: { text: `${config.bot.name} • ¡Cuentas frescas disponibles!` },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// MODERATION EMBEDS
// ═══════════════════════════════════════════════════════════════════════════

function moderationEmbed(action, target, moderator, reason, duration = null) {
    const actionConfig = {
        BAN: { emoji: '🔨', color: 0xFF0000, title: 'USUARIO BANEADO' },
        KICK: { emoji: '👢', color: 0xFF6600, title: 'USUARIO EXPULSADO' },
        WARN: { emoji: '⚠️', color: 0xFFCC00, title: 'ADVERTENCIA EMITIDA' },
        MUTE: { emoji: '🔇', color: 0x9900FF, title: 'USUARIO SILENCIADO' },
        UNBAN: { emoji: '🔓', color: 0x00FF00, title: 'USUARIO DESBANEADO' },
        UNMUTE: { emoji: '🔊', color: 0x00FF00, title: 'USUARIO DESMUTEADO' },
    };

    const cfg = actionConfig[action] || { emoji: '⚡', color: DESIGN.colors.moderation, title: action };

    const fields = [
        {
            name: '👤 Usuario',
            value: `<@${target.id}>\n\`${target.id}\``,
            inline: true
        },
        {
            name: '👮 Moderador',
            value: `<@${moderator.id}>`,
            inline: true
        },
        {
            name: '📝 Razón',
            value: `\`\`\`${reason || 'No especificada'}\`\`\``,
            inline: false
        },
    ];

    if (duration) {
        fields.push({
            name: '⏱️ Duración',
            value: `\`${duration}\``,
            inline: true
        });
    }

    return createEmbed({
        color: cfg.color,
        title: `${cfg.emoji} ${cfg.title}`,
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;31m═══ ACCIÓN DE MODERACIÓN ═══\u001b[0m\n` +
            `\`\`\``,
        fields,
        footer: { text: `${config.bot.name} • Sistema de Moderación` },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// GIVEAWAY EMBED
// ═══════════════════════════════════════════════════════════════════════════

function giveawayEmbed(title, prize, winnersCount, endsAt, participants = 0) {
    // Progress bar for time remaining
    const now = Date.now();
    const end = endsAt.getTime();
    const total = end - now;
    const remaining = Math.max(0, Math.min(100, (total / (24 * 60 * 60 * 1000)) * 100));

    const progressBar = DESIGN.progress.full.repeat(Math.floor(remaining / 10)) +
        DESIGN.progress.empty.repeat(10 - Math.floor(remaining / 10));

    return createEmbed({
        color: DESIGN.colors.giveaway,
        title: `🎉 ${title}`,
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;33m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;33m║\u001b[0m       \u001b[1;37m🎁 ¡SORTEO ACTIVO! 🎁\u001b[0m       \u001b[1;33m║\u001b[0m\n` +
            `\u001b[1;33m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> 🎯 **Presiona el botón para participar**\n\n` +
            `${DESIGN.separators.gradient}`,
        fields: [
            {
                name: '🎁 Premio',
                value: `\`\`\`${prize}\`\`\``,
                inline: true
            },
            {
                name: '🏆 Ganadores',
                value: `\`\`\`${winnersCount}\`\`\``,
                inline: true
            },
            {
                name: '👥 Participantes',
                value: `\`\`\`${participants}\`\`\``,
                inline: true
            },
            {
                name: '⏰ Termina',
                value: `<t:${Math.floor(end / 1000)}:R>\n\`${progressBar}\``,
                inline: false
            },
        ],
        footer: { text: `${config.bot.name} • ¡Buena suerte! 🍀` },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// STOCK INVENTORY EMBED
// ═══════════════════════════════════════════════════════════════════════════

function stockEmbed(services, guild) {
    const freeServices = services.filter(s => s.planType === 'FREE');
    const premiumServices = services.filter(s => s.planType === 'PREMIUM');
    const boosterServices = services.filter(s => s.planType === 'BOOSTER');

    const formatServiceList = (list, emoji) => {
        if (list.length === 0) return '*Sin servicios disponibles*';
        return list.map(s =>
            `${emoji} **${s.displayName}** — \`${s._count?.accounts || 0}\``
        ).join('\n');
    };

    const totalStock = services.reduce((acc, s) => acc + (s._count?.accounts || 0), 0);

    return createEmbed({
        color: DESIGN.colors.info,
        author: {
            name: guild?.name || config.bot.name,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
        title: '📦 INVENTARIO DE STOCK',
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;36m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;36m║\u001b[0m    \u001b[1;37m📊 ESTADO DEL INVENTARIO 📊\u001b[0m    \u001b[1;36m║\u001b[0m\n` +
            `\u001b[1;36m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> **Total disponible:** \`${totalStock}\` cuentas\n\n` +
            `${DESIGN.separators.thin}`,
        fields: [
            {
                name: '🆓 SERVICIOS FREE',
                value: formatServiceList(freeServices, '▸'),
                inline: false,
            },
            {
                name: '👑 SERVICIOS PREMIUM',
                value: formatServiceList(premiumServices, '▸'),
                inline: false,
            },
            {
                name: '💎 SERVICIOS BOOSTER',
                value: formatServiceList(boosterServices, '▸'),
                inline: false,
            },
        ],
        footer: { text: `${config.bot.name} • Actualizado` },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// WELCOME EMBED
// ═══════════════════════════════════════════════════════════════════════════

function welcomeEmbed(user, guild) {
    return createEmbed({
        color: DESIGN.colors.success,
        author: {
            name: `¡Bienvenido a ${guild.name}!`,
            iconURL: guild.iconURL({ dynamic: true }),
        },
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;32m║\u001b[0m    \u001b[1;37m🎉 ¡NUEVO MIEMBRO! 🎉\u001b[0m    \u001b[1;32m║\u001b[0m\n` +
            `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> ¡Hola ${user}! Bienvenido al servidor.\n\n` +
            `${DESIGN.separators.gradient}\n\n` +
            `📋 **Primeros pasos:**\n` +
            `> 1️⃣ Lee las reglas\n` +
            `> 2️⃣ Usa \`/register\` para registrarte\n` +
            `> 3️⃣ Comienza a generar con \`/gen\`\n\n` +
            `¡Disfruta tu estadía! 🚀`,
        thumbnail: user.displayAvatarURL({ dynamic: true, size: 256 }),
        footer: {
            text: `${config.bot.name} • Miembro #${guild.memberCount}`,
            iconURL: guild.iconURL({ dynamic: true }),
        },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

module.exports = {
    // Design System
    DESIGN,

    // Base
    createEmbed,

    // Status
    successEmbed,
    errorEmbed,
    warningEmbed,
    infoEmbed,

    // Premium
    premiumEmbed,
    boosterEmbed,

    // Features
    generationEmbed,
    generationAnnouncementEmbed,
    profileEmbed,
    restockEmbed,
    moderationEmbed,
    giveawayEmbed,
    stockEmbed,
    welcomeEmbed,
};
