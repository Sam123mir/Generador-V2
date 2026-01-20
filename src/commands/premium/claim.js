// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Claim Command
// Claim a premium key
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { claimKey } = require('../../services/keyService');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('claim')
        .setDescription('🎟️ Reclamar una clave premium')
        .addStringOption(option =>
            option
                .setName('clave')
                .setDescription('La clave premium (ej: SYNTH-XXXX-XXXX-XXXX)')
                .setRequired(true)
        ),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const keyCode = interaction.options.getString('clave');

        const result = await claimKey(keyCode, interaction.user.id);

        if (!result.success) {
            const errorMessages = {
                key_not_found: 'Esta clave no existe o es inválida.',
                key_already_used: 'Esta clave ya ha sido utilizada.',
                user_not_found: 'No estás registrado. Usa `/register` primero.',
                database_error: 'Error del sistema. Intenta de nuevo.',
            };

            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Clave Inválida',
                    errorMessages[result.error] || 'Error al reclamar la clave.'
                )],
            });
        }

        // Try to assign premium role
        try {
            if (config.roles.premium) {
                await interaction.member.roles.add(config.roles.premium);
            }
            if (config.roles.free && interaction.member.roles.cache.has(config.roles.free)) {
                await interaction.member.roles.remove(config.roles.free);
            }
        } catch (err) {
            // Role assignment failed
        }

        const expiryText = result.isPermanent
            ? '**Permanente** ♾️'
            : `<t:${Math.floor(result.expiry.getTime() / 1000)}:F>`;

        await interaction.editReply({
            embeds: [embeds.premiumEmbed(
                '🎉 ¡Clave Reclamada!',
                `¡Felicidades! Has desbloqueado **Premium**.\n\n` +
                `⏱️ **Duración:** ${result.duration}\n` +
                `📅 **Expira:** ${expiryText}\n\n` +
                `**Tus nuevos beneficios:**\n` +
                `• Acceso a \`/genp\` con más servicios\n` +
                `• Cooldown reducido de ${config.cooldowns.premium / 1000}s\n` +
                `• Acceso a canales premium\n` +
                `• Soporte prioritario\n\n` +
                `¡Disfruta de tu premium! 👑`
            )],
        });
    },
};
