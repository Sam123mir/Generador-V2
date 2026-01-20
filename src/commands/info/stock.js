// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Stock Command (Free Services)
// View free services inventory with pagination
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

const ITEMS_PER_PAGE = 10;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stock')
        .setDescription('🆓 Ver inventario de servicios gratuitos'),

    async execute(interaction) {
        await interaction.deferReply();

        // Get all free services with stock count
        const services = await prisma.service.findMany({
            where: {
                planType: 'FREE',
                isActive: true
            },
            include: {
                _count: {
                    select: { accounts: { where: { used: false } } }
                }
            },
            orderBy: { displayName: 'asc' }
        });

        if (services.length === 0) {
            return await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    'Sin Servicios',
                    '📦 No hay servicios gratuitos disponibles actualmente.'
                )],
            });
        }

        const totalPages = Math.ceil(services.length / ITEMS_PER_PAGE);
        const page = 0;

        const embed = createStockEmbed(services, page, interaction.guild, 'FREE');
        const components = services.length > ITEMS_PER_PAGE ? [createPaginationRow(page, totalPages, 'stock_free')] : [];

        await interaction.editReply({ embeds: [embed], components });
    },
};

function createStockEmbed(services, page, guild, planType) {
    const start = page * ITEMS_PER_PAGE;
    const pageServices = services.slice(start, start + ITEMS_PER_PAGE);
    const totalPages = Math.ceil(services.length / ITEMS_PER_PAGE);

    const totalStock = services.reduce((acc, s) => acc + (s._count?.accounts || 0), 0);

    const planConfig = {
        FREE: { emoji: '🆓', color: 0x9CA3AF, title: 'STOCK GRATUITO' },
        PREMIUM: { emoji: '👑', color: 0xFFD700, title: 'STOCK PREMIUM' },
        BOOSTER: { emoji: '💎', color: 0xFF73FA, title: 'STOCK BOOSTER' },
    };

    const cfg = planConfig[planType] || planConfig.FREE;

    const serviceList = pageServices.map((s, i) => {
        const stock = s._count?.accounts || 0;
        const stockBar = stock > 0
            ? '█'.repeat(Math.min(10, Math.ceil(stock / 50))) + '░'.repeat(Math.max(0, 10 - Math.ceil(stock / 50)))
            : '░░░░░░░░░░';
        const status = stock > 0 ? '🟢' : '🔴';
        return `${status} **${s.displayName}**\n\`${stockBar}\` \`${stock}\``;
    }).join('\n\n');

    return embeds.createEmbed({
        color: cfg.color,
        author: {
            name: guild?.name || config.bot.name,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
        title: `${cfg.emoji} ${cfg.title}`,
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;36m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;36m║\u001b[0m   \u001b[1;37m📦 INVENTARIO DISPONIBLE 📦\u001b[0m   \u001b[1;36m║\u001b[0m\n` +
            `\u001b[1;36m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> **Total:** \`${totalStock}\` cuentas en \`${services.length}\` servicios\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            serviceList,
        footer: {
            text: `${config.bot.name} • Página ${page + 1}/${totalPages} • Usa /gen [servicio]`,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
    });
}

function createPaginationRow(currentPage, totalPages, prefix) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`${prefix}_first`)
            .setEmoji('⏮️')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(currentPage === 0),
        new ButtonBuilder()
            .setCustomId(`${prefix}_prev`)
            .setEmoji('◀️')
            .setStyle(ButtonStyle.Primary)
            .setDisabled(currentPage === 0),
        new ButtonBuilder()
            .setCustomId(`${prefix}_page`)
            .setLabel(`${currentPage + 1}/${totalPages}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
        new ButtonBuilder()
            .setCustomId(`${prefix}_next`)
            .setEmoji('▶️')
            .setStyle(ButtonStyle.Primary)
            .setDisabled(currentPage >= totalPages - 1),
        new ButtonBuilder()
            .setCustomId(`${prefix}_last`)
            .setEmoji('⏭️')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(currentPage >= totalPages - 1),
    );
}

// Export helpers for button handler
module.exports.createStockEmbed = createStockEmbed;
module.exports.createPaginationRow = createPaginationRow;
module.exports.ITEMS_PER_PAGE = ITEMS_PER_PAGE;
