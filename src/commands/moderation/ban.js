// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Ban Command
// Ban a user from the server
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { banUser } = require('../../services/userService');
const { isStaff } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('🔨 Banear a un usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a banear')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('razon')
                .setDescription('Razón del ban')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option
                .setName('eliminar_mensajes')
                .setDescription('Eliminar mensajes del usuario (últimos 7 días)')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    async execute(interaction, client) {
        if (!isStaff(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Sin Permisos', 'No tienes permisos para banear usuarios.')],
                ephemeral: true,
            });
        }

        const targetUser = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('razon') || 'Sin razón especificada';
        const deleteMessages = interaction.options.getBoolean('eliminar_mensajes') || false;

        // Can't ban yourself
        if (targetUser.id === interaction.user.id) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'No puedes banearte a ti mismo.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            // Update database
            await banUser(targetUser.id, reason, interaction.user.id);

            // Ban from server
            await interaction.guild.members.ban(targetUser.id, {
                reason: `${reason} | Baneado por ${interaction.user.tag}`,
                deleteMessageSeconds: deleteMessages ? 604800 : 0, // 7 days
            });

            // Log to moderation channel
            if (config.channels.moderation) {
                try {
                    const modChannel = await client.channels.fetch(config.channels.moderation);
                    await modChannel.send({
                        embeds: [embeds.moderationEmbed('BAN', targetUser, interaction.user, reason)],
                    });
                } catch (err) { }
            }

            await interaction.editReply({
                embeds: [embeds.successEmbed(
                    'Usuario Baneado',
                    `🔨 **${targetUser.tag}** ha sido baneado.\n\n` +
                    `📝 **Razón:** ${reason}`
                )],
            });
        } catch (error) {
            await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    'No se pudo banear al usuario. Puede que tenga un rol superior.'
                )],
            });
        }
    },
};
