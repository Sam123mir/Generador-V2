// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Profile Command (Enterprise Edition)
// View user profiles with full statistics
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { getUserProfile, getRecentGenerations } = require('../../services/userService');
const embeds = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('perfil')
        .setDescription('📋 Ver perfil de usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a consultar (opcional)')
                .setRequired(false)
        ),

    async execute(interaction) {
        await interaction.deferReply();

        const targetUser = interaction.options.getUser('usuario') || interaction.user;
        const userData = await getUserProfile(targetUser.id);

        if (!userData) {
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Usuario No Encontrado',
                    targetUser.id === interaction.user.id
                        ? `❌ No estás registrado. Usa \`/register\` para comenzar.`
                        : `❌ El usuario **${targetUser.username}** no está registrado.`
                )],
            });
        }

        // Get recent generations
        const recentGens = await getRecentGenerations(targetUser.id, 5);

        const profileEmbed = embeds.profileEmbed(targetUser, userData, interaction.guild);

        // Add recent generations if any
        if (recentGens && recentGens.length > 0) {
            const genList = recentGens.map(g =>
                `> 🎮 **${g.service.displayName}** — <t:${Math.floor(new Date(g.createdAt).getTime() / 1000)}:R>`
            ).join('\n');

            profileEmbed.addFields({
                name: '📜 Generaciones Recientes',
                value: genList,
                inline: false,
            });
        }

        await interaction.editReply({ embeds: [profileEmbed] });
    },
};
