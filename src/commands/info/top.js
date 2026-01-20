// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Leaderboard Command (Enterprise Edition)
// Top generators ranking
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('top')
        .setDescription('🏆 Ver el ranking de generadores'),

    async execute(interaction) {
        await interaction.deferReply();

        // Get top 10 users by generations
        const topUsers = await prisma.user.findMany({
            where: { isBanned: false },
            orderBy: { totalGenerations: 'desc' },
            take: 10,
        });

        if (topUsers.length === 0) {
            return await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    'Sin Datos',
                    'Aún no hay generaciones registradas.'
                )],
            });
        }

        // Build leaderboard
        const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        const planEmojis = { FREE: '🆓', PREMIUM: '👑', BOOSTER: '💎' };

        const leaderboardLines = topUsers.map((user, index) => {
            const medal = medals[index];
            const planEmoji = planEmojis[user.plan] || '🆓';
            return `${medal} **${user.username}** ${planEmoji} — \`${user.totalGenerations}\` gens`;
        });

        const leaderboardEmbed = embeds.createEmbed({
            color: 0xFFD700,
            author: {
                name: interaction.guild.name,
                iconURL: interaction.guild.iconURL({ dynamic: true }),
            },
            title: '🏆 RANKING DE GENERADORES',
            description:
                `\`\`\`ansi\n` +
                `\u001b[1;33m╔══════════════════════════════════════╗\u001b[0m\n` +
                `\u001b[1;33m║\u001b[0m      \u001b[1;37m🏆 TOP GENERADORES 🏆\u001b[0m      \u001b[1;33m║\u001b[0m\n` +
                `\u001b[1;33m╚══════════════════════════════════════╝\u001b[0m\n` +
                `\`\`\`\n\n` +
                leaderboardLines.join('\n\n') +
                `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
            footer: {
                text: `${config.bot.name} • ¡Genera más para subir!`,
                iconURL: interaction.guild.iconURL({ dynamic: true }),
            },
        });

        await interaction.editReply({ embeds: [leaderboardEmbed] });
    },
};
