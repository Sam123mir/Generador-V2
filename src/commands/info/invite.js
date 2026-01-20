// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Invite Command
// Generate and track server invites
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invite')
        .setDescription('🔗 Generar un enlace de invitación al servidor')
        .addIntegerOption(option =>
            option
                .setName('usos')
                .setDescription('Número máximo de usos (0 = ilimitado)')
                .setRequired(false)
                .setMinValue(0)
                .setMaxValue(100)
        )
        .addStringOption(option =>
            option
                .setName('duracion')
                .setDescription('Duración del enlace')
                .setRequired(false)
                .addChoices(
                    { name: '30 minutos', value: '1800' },
                    { name: '1 hora', value: '3600' },
                    { name: '6 horas', value: '21600' },
                    { name: '12 horas', value: '43200' },
                    { name: '1 día', value: '86400' },
                    { name: '7 días', value: '604800' },
                    { name: 'Permanente', value: '0' }
                )
        ),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const maxUses = interaction.options.getInteger('usos') ?? 0;
        const maxAge = parseInt(interaction.options.getString('duracion') ?? '86400');

        try {
            // Create invite
            const invite = await interaction.channel.createInvite({
                maxAge: maxAge,
                maxUses: maxUses,
                unique: true,
                reason: `Invite created by ${interaction.user.tag}`,
            });

            // Duration text
            const durationText = maxAge === 0 ? 'Permanente' :
                maxAge === 1800 ? '30 minutos' :
                    maxAge === 3600 ? '1 hora' :
                        maxAge === 21600 ? '6 horas' :
                            maxAge === 43200 ? '12 horas' :
                                maxAge === 86400 ? '1 día' :
                                    maxAge === 604800 ? '7 días' : `${maxAge}s`;

            const inviteEmbed = embeds.createEmbed({
                color: 0x5865F2,
                title: '🔗 Enlace de Invitación Generado',
                description:
                    `\`\`\`ansi\n` +
                    `\u001b[1;34m╔══════════════════════════════════════╗\u001b[0m\n` +
                    `\u001b[1;34m║\u001b[0m     \u001b[1;37m📨 INVITACIÓN CREADA 📨\u001b[0m     \u001b[1;34m║\u001b[0m\n` +
                    `\u001b[1;34m╚══════════════════════════════════════╝\u001b[0m\n` +
                    `\`\`\`\n\n` +
                    `**📎 Enlace:**\n` +
                    `\`\`\`\nhttps://discord.gg/${invite.code}\n\`\`\``,
                fields: [
                    {
                        name: '🔢 Código',
                        value: `\`${invite.code}\``,
                        inline: true
                    },
                    {
                        name: '📊 Usos Máx',
                        value: `\`${maxUses === 0 ? '∞' : maxUses}\``,
                        inline: true
                    },
                    {
                        name: '⏱️ Duración',
                        value: `\`${durationText}\``,
                        inline: true
                    },
                    {
                        name: '📍 Canal',
                        value: `${interaction.channel}`,
                        inline: true
                    },
                ],
                footer: {
                    text: `${config.bot.name} • Comparte este enlace para invitar gente`,
                },
            });

            await interaction.editReply({ embeds: [inviteEmbed] });

        } catch (error) {
            await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    `❌ No pude crear la invitación: ${error.message}\n\n` +
                    `Asegúrate de que el bot tenga permisos para crear invitaciones.`
                )],
            });
        }
    },
};
