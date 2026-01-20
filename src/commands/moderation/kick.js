// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Kick Command
// Kick a user from the server
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { isStaff } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');
const prisma = require('../../database/prisma');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('👢 Expulsar a un usuario del servidor')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a expulsar')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('razon')
                .setDescription('Razón de la expulsión')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

    async execute(interaction, client) {
        if (!isStaff(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Sin Permisos', 'No tienes permisos para expulsar usuarios.')],
                ephemeral: true,
            });
        }

        const targetUser = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('razon') || 'Sin razón especificada';

        if (targetUser.id === interaction.user.id) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'No puedes expulsarte a ti mismo.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            const member = await interaction.guild.members.fetch(targetUser.id);

            // Notify user before kick
            try {
                await targetUser.send({
                    embeds: [embeds.errorEmbed(
                        'Has sido Expulsado',
                        `Has sido expulsado de **${interaction.guild.name}**.\n\n` +
                        `📝 **Razón:** ${reason}`
                    )],
                });
            } catch (err) { }

            // Kick
            await member.kick(`${reason} | Expulsado por ${interaction.user.tag}`);

            // Log moderation action
            await prisma.moderationLog.create({
                data: {
                    action: 'KICK',
                    targetId: targetUser.id,
                    moderatorId: interaction.user.id,
                    reason,
                }
            });

            // Log to moderation channel
            if (config.channels.moderation) {
                try {
                    const modChannel = await client.channels.fetch(config.channels.moderation);
                    await modChannel.send({
                        embeds: [embeds.moderationEmbed('KICK', targetUser, interaction.user, reason)],
                    });
                } catch (err) { }
            }

            await interaction.editReply({
                embeds: [embeds.successEmbed(
                    'Usuario Expulsado',
                    `👢 **${targetUser.tag}** ha sido expulsado.\n\n` +
                    `📝 **Razón:** ${reason}`
                )],
            });
        } catch (error) {
            await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    'No se pudo expulsar al usuario. Puede que tenga un rol superior o no esté en el servidor.'
                )],
            });
        }
    },
};
