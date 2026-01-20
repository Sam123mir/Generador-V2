// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Server Command
// Display server information and statistics
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('server')
        .setDescription('📊 Ver información del servidor'),

    async execute(interaction) {
        await interaction.deferReply();

        const guild = interaction.guild;

        // Fetch guild with counts
        const fetchedGuild = await guild.fetch();

        // Get database stats
        const [userCount, premiumCount, boosterCount, serviceCount, stockCount] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { plan: 'PREMIUM' } }),
            prisma.user.count({ where: { plan: 'BOOSTER' } }),
            prisma.service.count({ where: { isActive: true } }),
            prisma.account.count({ where: { used: false } }),
        ]);

        const serverEmbed = embeds.createEmbed({
            color: config.colors.primary,
            title: `📊 ${guild.name}`,
            thumbnail: guild.iconURL({ dynamic: true, size: 256 }),
            fields: [
                // Server Info
                { name: '👥 Miembros', value: `${guild.memberCount}`, inline: true },
                { name: '💎 Boosts', value: `${guild.premiumSubscriptionCount || 0}`, inline: true },
                { name: '📈 Nivel Boost', value: `Tier ${guild.premiumTier}`, inline: true },

                // Channels
                { name: '💬 Canales de Texto', value: `${guild.channels.cache.filter(c => c.type === 0).size}`, inline: true },
                { name: '🔊 Canales de Voz', value: `${guild.channels.cache.filter(c => c.type === 2).size}`, inline: true },
                { name: '📁 Categorías', value: `${guild.channels.cache.filter(c => c.type === 4).size}`, inline: true },

                // Roles
                { name: '🎭 Roles', value: `${guild.roles.cache.size}`, inline: true },
                { name: '😀 Emojis', value: `${guild.emojis.cache.size}`, inline: true },
                { name: '🎨 Stickers', value: `${guild.stickers.cache.size}`, inline: true },

                // SYNTH-GEN Stats
                { name: '\u200B', value: '**━━━ SYNTH-GEN Stats ━━━**', inline: false },
                { name: '📝 Usuarios Registrados', value: `${userCount}`, inline: true },
                { name: '👑 Usuarios Premium', value: `${premiumCount}`, inline: true },
                { name: '💎 Usuarios Booster', value: `${boosterCount}`, inline: true },
                { name: '🎮 Servicios Activos', value: `${serviceCount}`, inline: true },
                { name: '📦 Stock Disponible', value: `${stockCount} cuentas`, inline: true },

                // Server Meta
                { name: '\u200B', value: '**━━━ Información ━━━**', inline: false },
                { name: '🆔 Server ID', value: `\`${guild.id}\``, inline: true },
                { name: '👤 Owner', value: `<@${guild.ownerId}>`, inline: true },
                { name: '📅 Creado', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
            ],
        });

        if (guild.bannerURL()) {
            serverEmbed.setImage(guild.bannerURL({ size: 512 }));
        }

        await interaction.editReply({ embeds: [serverEmbed] });
    },
};
