// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - RemoveP Command
// Remove premium from a user
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { removePremium, getPremiumUsers } = require('../../services/premiumService');
const { isOwner, isStaff } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('removep')
        .setDescription('❌ Quitar premium a un usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a quitar premium')
                .setRequired(true)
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

        const result = await removePremium(targetUser.id, interaction.user.id);

        if (!result.success) {
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    'No se pudo quitar el premium. El usuario puede no estar registrado.'
                )],
            });
        }

        // Try to remove premium role and add free role
        try {
            const member = await interaction.guild.members.fetch(targetUser.id);

            if (config.roles.premium && member.roles.cache.has(config.roles.premium)) {
                await member.roles.remove(config.roles.premium);
            }
            if (config.roles.free) {
                await member.roles.add(config.roles.free);
            }
        } catch (err) {
            // User might not be in server
        }

        // Notify the user
        try {
            await targetUser.send({
                embeds: [embeds.infoEmbed(
                    'Premium Removido',
                    `Tu suscripción premium en **${interaction.guild.name}** ha sido removida.\n\n` +
                    `Tu plan actual es: **FREE**`
                )],
            });
        } catch (err) {
            // DMs disabled
        }

        await interaction.editReply({
            embeds: [embeds.successEmbed(
                'Premium Removido',
                `✅ Se ha quitado el premium a ${targetUser}\n\n` +
                `Su plan actual es: **FREE**`
            )],
        });
    },
};
