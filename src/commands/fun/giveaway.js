// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Giveaway Command
// Create giveaways with button participation
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { createGiveaway } = require('../../services/giveawayService');
const { isStaff } = require('../../utils/permissions');
const { parseDuration } = require('../../utils/duration');
const embeds = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('giveaway')
        .setDescription('🎉 Crear un sorteo')
        .addStringOption(option =>
            option
                .setName('titulo')
                .setDescription('Título del sorteo')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('premio')
                .setDescription('Premio del sorteo')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('duracion')
                .setDescription('Duración del sorteo (ej: 1h, 1d, 7d)')
                .setRequired(true)
                .addChoices(
                    { name: '5 Minutos', value: '5m' },
                    { name: '30 Minutos', value: '30m' },
                    { name: '1 Hora', value: '1h' },
                    { name: '6 Horas', value: '6h' },
                    { name: '12 Horas', value: '12h' },
                    { name: '1 Día', value: '1d' },
                    { name: '3 Días', value: '3d' },
                    { name: '7 Días', value: '7d' }
                )
        )
        .addIntegerOption(option =>
            option
                .setName('ganadores')
                .setDescription('Cantidad de ganadores')
                .setRequired(false)
                .setMinValue(1)
                .setMaxValue(20)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),

    async execute(interaction) {
        if (!isStaff(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Sin Permisos', 'No tienes permisos para crear sorteos.')],
                ephemeral: true,
            });
        }

        const title = interaction.options.getString('titulo');
        const prize = interaction.options.getString('premio');
        const durationStr = interaction.options.getString('duracion');
        const winnersCount = interaction.options.getInteger('ganadores') || 1;

        const durationMs = parseDuration(durationStr);
        if (!durationMs) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'Duración inválida.')],
                ephemeral: true,
            });
        }

        const endsAt = new Date(Date.now() + durationMs);

        // Create giveaway embed
        const giveawayEmbed = embeds.giveawayEmbed(title, prize, winnersCount, endsAt, 0);

        // Create button
        const row = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId('giveaway_join:PLACEHOLDER')
                    .setLabel('🎉 Participar')
                    .setStyle(ButtonStyle.Primary)
            );

        await interaction.deferReply();

        // Send message
        const message = await interaction.channel.send({
            embeds: [giveawayEmbed],
            components: [row],
        });

        // Update button with correct ID
        const updatedRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`giveaway_join:TEMP`)
                    .setLabel('🎉 Participar')
                    .setStyle(ButtonStyle.Primary)
            );

        // Save to database
        const giveaway = await createGiveaway({
            messageId: message.id,
            channelId: interaction.channel.id,
            title,
            prize,
            winnersCount,
            endsAt,
            createdById: interaction.user.id,
        });

        // Update button with real giveaway ID
        const finalRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder()
                    .setCustomId(`giveaway_join:${giveaway.id}`)
                    .setLabel('🎉 Participar')
                    .setStyle(ButtonStyle.Primary)
            );

        await message.edit({ components: [finalRow] });

        await interaction.editReply({
            embeds: [embeds.successEmbed(
                'Sorteo Creado',
                `✅ El sorteo ha sido creado exitosamente.\n\n` +
                `**Título:** ${title}\n` +
                `**Premio:** ${prize}\n` +
                `**Ganadores:** ${winnersCount}\n` +
                `**Termina:** <t:${Math.floor(endsAt.getTime() / 1000)}:R>`
            )],
        });
    },
};
