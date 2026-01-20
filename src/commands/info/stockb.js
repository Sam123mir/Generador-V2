// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Stock Booster Command
// View all services inventory with pagination (Booster has access to everything)
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

const ITEMS_PER_PAGE = 10;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stockb')
        .setDescription('💎 Ver inventario completo (todos los servicios)'),

    async execute(interaction) {
        await interaction.deferReply();

        // Get ONLY booster services
        const services = await prisma.service.findMany({
            where: {
                planType: 'BOOSTER',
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
                embeds: [embeds.boosterEmbed(
                    'Sin Servicios',
                    '📦 No hay servicios disponibles actualmente.'
                )],
            });
        }

        const totalPages = Math.ceil(services.length / ITEMS_PER_PAGE);
        const page = 0;

        const embed = createBoosterStockEmbed(services, page, interaction.guild);
        const components = services.length > ITEMS_PER_PAGE ? [createPaginationRow(page, totalPages, 'stock_booster')] : [];

        await interaction.editReply({ embeds: [embed], components });
    },
};

function createBoosterStockEmbed(services, page, guild) {
    const start = page * ITEMS_PER_PAGE;
    const pageServices = services.slice(start, start + ITEMS_PER_PAGE);
    const totalPages = Math.ceil(services.length / ITEMS_PER_PAGE);

    const totalStock = services.reduce((acc, s) => acc + (s._count?.accounts || 0), 0);

    const serviceList = pageServices.map((s, i) => {
        const stock = s._count?.accounts || 0;
        const stockBar = stock > 0
            ? '█'.repeat(Math.min(10, Math.ceil(stock / 50))) + '░'.repeat(Math.max(0, 10 - Math.ceil(stock / 50)))
            : '░░░░░░░░░░';
        const status = stock > 0 ? '🟢' : '🔴';
        return `${status} 💎 **${s.displayName}**\n\`${stockBar}\` \`${stock}\``;
    }).join('\n\n');

    return embeds.createEmbed({
        color: 0xFF73FA,
        author: {
            name: guild?.name || config.bot.name,
            iconURL: guild?.iconURL({ dynamic: true }),
        },
        title: '💎 STOCK BOOSTER',
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;35m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;35m║\u001b[0m   \u001b[1;37m💎 SERVICIOS EXCLUSIVOS 💎\u001b[0m   \u001b[1;35m║\u001b[0m\n` +
            `\u001b[1;35m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n` +
            `> **Total:** \`${totalStock}\` cuentas en \`${services.length}\` servicios\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            (serviceList || '*No hay servicios booster disponibles*'),
        footer: {
            text: `${config.bot.name} • Página ${page + 1}/${totalPages} • Usa /genb [servicio]`,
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

module.exports.createBoosterStockEmbed = createBoosterStockEmbed;
module.exports.createPaginationRow = createPaginationRow;
module.exports.ITEMS_PER_PAGE = ITEMS_PER_PAGE;
