// ═══════════════════════════════════════════════════════════════════════════
// ███████╗██╗   ██╗███╗   ██╗████████╗██╗  ██╗     ██████╗ ███████╗███╗   ██╗
// ██╔════╝╚██╗ ██╔╝████╗  ██║╚══██╔══╝██║  ██║    ██╔════╝ ██╔════╝████╗  ██║
// ███████╗ ╚████╔╝ ██╔██╗ ██║   ██║   ███████║    ██║  ███╗█████╗  ██╔██╗ ██║
// ╚════██║  ╚██╔╝  ██║╚██╗██║   ██║   ██╔══██║    ██║   ██║██╔══╝  ██║╚██╗██║
// ███████║   ██║   ██║ ╚████║   ██║   ██║  ██║    ╚██████╔╝███████╗██║ ╚████║
// ╚══════╝   ╚═╝   ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝     ╚═════╝ ╚══════╝╚═╝  ╚═══╝
// ═══════════════════════════════════════════════════════════════════════════
// GEN FREE COMMAND - Enterprise Edition
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { getServicesForPlan, generateAccount } = require('../../services/generationService');
const { checkCooldown, setCooldown, formatRemaining } = require('../../utils/cooldown');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gen')
        .setDescription('🎮 Generar una cuenta gratuita')
        .addStringOption(option =>
            option
                .setName('servicio')
                .setDescription('Servicio a generar')
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused().toLowerCase();
        const services = await getServicesForPlan('FREE');

        const filtered = services
            .filter(s => s._count.accounts > 0)
            .filter(s =>
                s.displayName.toLowerCase().includes(focusedValue) ||
                s.name.toLowerCase().includes(focusedValue)
            )
            .slice(0, 25);

        await interaction.respond(
            filtered.map(service => ({
                name: `🎮 ${service.displayName} — ${service._count.accounts} disponibles`,
                value: service.name,
            }))
        );
    },

    async execute(interaction, client) {
        // Check cooldown
        const { onCooldown, remaining } = await checkCooldown(interaction.user.id, 'gen');

        if (onCooldown) {
            return await interaction.reply({
                embeds: [embeds.warningEmbed(
                    'Cooldown Activo',
                    `⏳ Debes esperar **${formatRemaining(remaining)}** antes de generar otra cuenta.\n\n` +
                    `💡 **Tip:** Los usuarios **Premium** tienen cooldown reducido.`
                )],
                ephemeral: true,
            });
        }

        await interaction.deferReply({ ephemeral: true });

        const serviceName = interaction.options.getString('servicio');
        const userPlan = interaction.userData?.plan || 'FREE';

        // Generate account
        const result = await generateAccount(interaction.user.id, serviceName, userPlan);

        if (!result.success) {
            const errorMessages = {
                service_not_found: '❌ El servicio solicitado no existe.',
                insufficient_plan: '🔒 No tienes acceso a este servicio. Actualiza tu plan.',
                out_of_stock: '📦 Este servicio no tiene cuentas disponibles. Intenta más tarde.',
                database_error: '⚠️ Error del sistema. Intenta de nuevo.',
            };

            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error de Generación',
                    errorMessages[result.error] || 'Error desconocido.'
                )],
            });
        }

        // Set cooldown
        await setCooldown(interaction.user.id, 'gen', userPlan);

        // Create generation embed
        const genEmbed = embeds.generationEmbed(
            result.serviceName,
            result.account,
            result.remaining,
            'FREE'
        );

        // Send account via DM
        let dmSent = false;
        try {
            await interaction.user.send({ embeds: [genEmbed] });
            dmSent = true;
        } catch (error) {
            // DMs disabled - will show in ephemeral
        }

        // Post public announcement in channel
        try {
            const announcementEmbed = embeds.generationAnnouncementEmbed(
                interaction.user,
                result.serviceName,
                interaction.guild,
                'FREE'
            );
            await interaction.channel.send({ embeds: [announcementEmbed] });
        } catch (err) {
            // Can't post in channel
        }

        // Reply to user
        if (dmSent) {
            await interaction.editReply({
                embeds: [embeds.successEmbed(
                    'Cuenta Generada',
                    `✅ Te he enviado tu cuenta de **${result.serviceName}** por DM.\n\n` +
                    `📦 **Stock restante:** \`${result.remaining}\` cuentas\n` +
                    `⏱️ **Próxima generación:** <t:${Math.floor((Date.now() + config.cooldowns[userPlan.toLowerCase()]) / 1000)}:R>`
                )],
            });
        } else {
            // DMs closed - show account here
            await interaction.editReply({ embeds: [genEmbed] });
        }
    },
};
