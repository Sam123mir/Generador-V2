// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Warn Command
// Warn a user (cumulative)
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addWarning, banUser } = require('../../services/userService');
const prisma = require('../../database/prisma');
const { isStaff } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('⚠️ Advertir a un usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a advertir')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('razon')
                .setDescription('Razón de la advertencia')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction, client) {
        if (!isStaff(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Sin Permisos', 'No tienes permisos para advertir usuarios.')],
                ephemeral: true,
            });
        }

        const targetUser = interaction.options.getUser('usuario');
        const reason = interaction.options.getString('razon');

        if (targetUser.id === interaction.user.id) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'No puedes advertirte a ti mismo.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            // Check if user exists in database
            let userData = await prisma.user.findUnique({
                where: { id: targetUser.id }
            });

            if (!userData) {
                // Create user if not registered
                userData = await prisma.user.create({
                    data: {
                        id: targetUser.id,
                        username: targetUser.username,
                    }
                });
            }

            // Add warning
            const updatedUser = await addWarning(targetUser.id, reason, interaction.user.id);
            const totalWarnings = updatedUser.warnings;
            const maxWarnings = config.antiAbuse.maxWarnings;

            // Check if should auto-ban
            if (totalWarnings >= maxWarnings) {
                await banUser(targetUser.id, `Auto-ban: ${maxWarnings} advertencias alcanzadas`, interaction.user.id);

                try {
                    await interaction.guild.members.ban(targetUser.id, {
                        reason: `Auto-ban: Alcanzó ${maxWarnings} advertencias | Última: ${reason}`,
                    });
                } catch (err) { }

                await interaction.editReply({
                    embeds: [embeds.errorEmbed(
                        'Usuario Baneado Automáticamente',
                        `🔨 **${targetUser.tag}** ha sido baneado automáticamente.\n\n` +
                        `📊 **Advertencias:** ${totalWarnings}/${maxWarnings}\n` +
                        `📝 **Última razón:** ${reason}`
                    )],
                });
                return;
            }

            // Notify user
            try {
                await targetUser.send({
                    embeds: [embeds.warningEmbed(
                        'Has Recibido una Advertencia',
                        `⚠️ **Advertencia ${totalWarnings}/${maxWarnings}**\n\n` +
                        `**Servidor:** ${interaction.guild.name}\n` +
                        `**Razón:** ${reason}\n\n` +
                        `Si alcanzas ${maxWarnings} advertencias serás baneado automáticamente.`
                    )],
                });
            } catch (err) { }

            // Log to moderation channel
            if (config.channels.moderation) {
                try {
                    const modChannel = await client.channels.fetch(config.channels.moderation);
                    await modChannel.send({
                        embeds: [embeds.moderationEmbed('WARN', targetUser, interaction.user, reason)
                            .addFields({ name: 'Advertencias', value: `${totalWarnings}/${maxWarnings}`, inline: true })],
                    });
                } catch (err) { }
            }

            await interaction.editReply({
                embeds: [embeds.warningEmbed(
                    'Usuario Advertido',
                    `⚠️ **${targetUser.tag}** ha sido advertido.\n\n` +
                    `📊 **Advertencias:** ${totalWarnings}/${maxWarnings}\n` +
                    `📝 **Razón:** ${reason}`
                )],
            });
        } catch (error) {
            await interaction.editReply({
                embeds: [embeds.errorEmbed('Error', 'No se pudo advertir al usuario.')],
            });
        }
    },
};
