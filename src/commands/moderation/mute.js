// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Mute Command
// Timeout a user
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { isStaff } = require('../../utils/permissions');
const { parseDuration, formatDuration } = require('../../utils/duration');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');
const prisma = require('../../database/prisma');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mute')
        .setDescription('🔇 Silenciar a un usuario')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a silenciar')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('duracion')
                .setDescription('Duración (ej: 1h, 1d, 7d)')
                .setRequired(true)
                .addChoices(
                    { name: '5 Minutos', value: '5m' },
                    { name: '10 Minutos', value: '10m' },
                    { name: '30 Minutos', value: '30m' },
                    { name: '1 Hora', value: '1h' },
                    { name: '6 Horas', value: '6h' },
                    { name: '12 Horas', value: '12h' },
                    { name: '1 Día', value: '1d' },
                    { name: '7 Días', value: '7d' }
                )
        )
        .addStringOption(option =>
            option
                .setName('razon')
                .setDescription('Razón del mute')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    async execute(interaction, client) {
        if (!isStaff(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Sin Permisos', 'No tienes permisos para silenciar usuarios.')],
                ephemeral: true,
            });
        }

        const targetUser = interaction.options.getUser('usuario');
        const durationStr = interaction.options.getString('duracion');
        const reason = interaction.options.getString('razon') || 'Sin razón especificada';

        if (targetUser.id === interaction.user.id) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'No puedes silenciarte a ti mismo.')],
                ephemeral: true,
            });
        }

        const durationMs = parseDuration(durationStr);
        if (!durationMs || durationMs === 0) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'Duración inválida.')],
                ephemeral: true,
            });
        }

        // Discord timeout max is 28 days
        const maxTimeout = 28 * 24 * 60 * 60 * 1000;
        if (durationMs > maxTimeout) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'La duración máxima es 28 días.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            const member = await interaction.guild.members.fetch(targetUser.id);

            // Apply timeout
            await member.timeout(durationMs, `${reason} | Por ${interaction.user.tag}`);

            // Log moderation action
            await prisma.moderationLog.create({
                data: {
                    action: 'MUTE',
                    targetId: targetUser.id,
                    moderatorId: interaction.user.id,
                    reason,
                    duration: formatDuration(durationMs),
                }
            });

            // Notify user
            try {
                await targetUser.send({
                    embeds: [embeds.warningEmbed(
                        'Has sido Silenciado',
                        `Has sido silenciado en **${interaction.guild.name}**.\n\n` +
                        `⏱️ **Duración:** ${formatDuration(durationMs)}\n` +
                        `📝 **Razón:** ${reason}`
                    )],
                });
            } catch (err) { }

            // Log to moderation channel
            if (config.channels.moderation) {
                try {
                    const modChannel = await client.channels.fetch(config.channels.moderation);
                    await modChannel.send({
                        embeds: [embeds.moderationEmbed('MUTE', targetUser, interaction.user, reason, formatDuration(durationMs))],
                    });
                } catch (err) { }
            }

            await interaction.editReply({
                embeds: [embeds.successEmbed(
                    'Usuario Silenciado',
                    `🔇 **${targetUser.tag}** ha sido silenciado.\n\n` +
                    `⏱️ **Duración:** ${formatDuration(durationMs)}\n` +
                    `📝 **Razón:** ${reason}`
                )],
            });
        } catch (error) {
            await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    'No se pudo silenciar al usuario. Puede que tenga un rol superior.'
                )],
            });
        }
    },
};
