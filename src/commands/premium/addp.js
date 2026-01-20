// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - AddP Command
// Add premium to a user
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { addPremium } = require('../../services/premiumService');
const { isOwner, isStaff } = require('../../utils/permissions');
const { getDurationChoices, formatDuration, parseDuration } = require('../../utils/duration');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('addp')
        .setDescription('👑 Añadir premium a un usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a dar premium')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('duracion')
                .setDescription('Duración del premium')
                .setRequired(true)
                .addChoices(...getDurationChoices())
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction, client) {
        // Check permissions
        const hasPermission = await isOwner(interaction.user.id) || isStaff(interaction.member);

        if (!hasPermission) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Sin Permisos',
                    'Solo los administradores pueden usar este comando.'
                )],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        const targetUser = interaction.options.getUser('usuario');
        const duration = interaction.options.getString('duracion');

        const result = await addPremium(targetUser.id, duration, interaction.user.id);

        if (!result.success) {
            const errorMessages = {
                invalid_duration: 'Duración inválida.',
                user_not_found: 'El usuario no está registrado. Deben usar `/register` primero.',
                database_error: 'Error del sistema.',
            };
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    errorMessages[result.error] || 'Error desconocido.'
                )],
            });
        }

        // Try to assign premium role
        try {
            const member = await interaction.guild.members.fetch(targetUser.id);

            if (config.roles.premium) {
                await member.roles.add(config.roles.premium);
            }
            if (config.roles.free && member.roles.cache.has(config.roles.free)) {
                await member.roles.remove(config.roles.free);
            }
        } catch (err) {
            // User might not be in server
        }

        // Notify the user
        try {
            await targetUser.send({
                embeds: [embeds.premiumEmbed(
                    '¡Felicidades! 🎉',
                    `Has recibido **Premium** en **${interaction.guild.name}**!\n\n` +
                    `⏱️ **Duración:** ${result.duration}\n` +
                    (result.expiry
                        ? `📅 **Expira:** <t:${Math.floor(result.expiry.getTime() / 1000)}:F>`
                        : `📅 **Duración:** Permanente`) +
                    `\n\n¡Disfruta de tus beneficios!`
                )],
            });
        } catch (err) {
            // DMs disabled
        }

        await interaction.editReply({
            embeds: [embeds.premiumEmbed(
                'Premium Añadido',
                `✅ Se ha añadido premium a ${targetUser}\n\n` +
                `⏱️ **Duración:** ${result.duration}\n` +
                (result.expiry
                    ? `📅 **Expira:** <t:${Math.floor(result.expiry.getTime() / 1000)}:F>`
                    : `📅 **Duración:** Permanente`)
            )],
        });
    },
};
