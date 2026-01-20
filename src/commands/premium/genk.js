// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - GenK Command
// Generate premium keys
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { generateKey } = require('../../services/keyService');
const { isOwner, isStaff } = require('../../utils/permissions');
const { getDurationChoices } = require('../../utils/duration');
const embeds = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('genk')
        .setDescription('🔑 Generar una clave premium')
        .addStringOption(option =>
            option
                .setName('duracion')
                .setDescription('Duración de la clave')
                .setRequired(true)
                .addChoices(...getDurationChoices())
        )
        .addIntegerOption(option =>
            option
                .setName('cantidad')
                .setDescription('Cantidad de claves a generar (máx 10)')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(10)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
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

        await interaction.deferReply({ ephemeral: true });

        const duration = interaction.options.getString('duracion');
        const quantity = interaction.options.getInteger('cantidad') || 1;

        const keys = [];
        for (let i = 0; i < quantity; i++) {
            const result = await generateKey(duration, interaction.user.id);
            if (result.success) {
                keys.push(result.key);
            }
        }

        if (keys.length === 0) {
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    'No se pudieron generar las claves.'
                )],
            });
        }

        const keysText = keys.map(k => `\`${k}\``).join('\n');

        await interaction.editReply({
            embeds: [embeds.premiumEmbed(
                `🔑 ${keys.length} Clave${keys.length > 1 ? 's' : ''} Generada${keys.length > 1 ? 's' : ''}`,
                `**Duración:** ${duration}\n\n` +
                `**Claves:**\n${keysText}\n\n` +
                `Los usuarios pueden reclamar estas claves con \`/claim <clave>\``
            )],
        });
    },
};
