// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Stats Command (Enterprise Edition)
// Bot and server statistics dashboard
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, version: djsVersion } = require('discord.js');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('📊 Ver estadísticas completas del bot'),

    async execute(interaction, client) {
        await interaction.deferReply();

        // Gather all statistics
        const [
            totalUsers,
            premiumUsers,
            boosterUsers,
            bannedUsers,
            totalServices,
            totalStock,
            totalGenerations,
            totalKeys,
            unusedKeys,
        ] = await Promise.all([
            prisma.user.count(),
            prisma.user.count({ where: { plan: 'PREMIUM' } }),
            prisma.user.count({ where: { plan: 'BOOSTER' } }),
            prisma.user.count({ where: { isBanned: true } }),
            prisma.service.count({ where: { isActive: true } }),
            prisma.account.count({ where: { used: false } }),
            prisma.generation.count(),
            prisma.key.count(),
            prisma.key.count({ where: { used: false } }),
        ]);

        // System info
        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor((uptime % 86400) / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const uptimeString = `${days}d ${hours}h ${minutes}m`;

        const memoryUsage = process.memoryUsage();
        const usedMemory = Math.round(memoryUsage.heapUsed / 1024 / 1024);

        const statsEmbed = embeds.createEmbed({
            color: 0x5865F2,
            author: {
                name: config.bot.name,
                iconURL: client.user.displayAvatarURL({ dynamic: true }),
            },
            title: '📊 PANEL DE ESTADÍSTICAS',
            description:
                `\`\`\`ansi\n` +
                `\u001b[1;36m╔══════════════════════════════════════╗\u001b[0m\n` +
                `\u001b[1;36m║\u001b[0m   \u001b[1;37m📈 SYNTH-GEN ANALYTICS 📈\u001b[0m   \u001b[1;36m║\u001b[0m\n` +
                `\u001b[1;36m╚══════════════════════════════════════╝\u001b[0m\n` +
                `\`\`\``,
            fields: [
                // Users Section
                {
                    name: '👥 USUARIOS',
                    value:
                        `\`\`\`\n` +
                        `Total:    ${totalUsers}\n` +
                        `Premium:  ${premiumUsers}\n` +
                        `Booster:  ${boosterUsers}\n` +
                        `Baneados: ${bannedUsers}\n` +
                        `\`\`\``,
                    inline: true
                },
                // Stock Section
                {
                    name: '📦 INVENTARIO',
                    value:
                        `\`\`\`\n` +
                        `Servicios: ${totalServices}\n` +
                        `Stock:     ${totalStock}\n` +
                        `Generados: ${totalGenerations}\n` +
                        `Keys:      ${unusedKeys}/${totalKeys}\n` +
                        `\`\`\``,
                    inline: true
                },
                // System Section
                {
                    name: '🖥️ SISTEMA',
                    value:
                        `\`\`\`\n` +
                        `Uptime:  ${uptimeString}\n` +
                        `Memoria: ${usedMemory}MB\n` +
                        `Node.js: ${process.version}\n` +
                        `D.js:    v${djsVersion}\n` +
                        `\`\`\``,
                    inline: true
                },
                // Bot Info
                {
                    name: '🤖 BOT INFO',
                    value:
                        `> **Tag:** \`${client.user.tag}\`\n` +
                        `> **Versión:** \`v${config.bot.version}\`\n` +
                        `> **Comandos:** \`${client.commands.size}\`\n` +
                        `> **Servidores:** \`${client.guilds.cache.size}\`\n` +
                        `> **Ping:** \`${client.ws.ping}ms\``,
                    inline: false
                },
            ],
            footer: {
                text: `${config.bot.name} • Enterprise Edition`,
                iconURL: interaction.guild.iconURL({ dynamic: true }),
            },
        });

        await interaction.editReply({ embeds: [statsEmbed] });
    },
};
