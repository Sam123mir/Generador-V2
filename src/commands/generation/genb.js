// ═══════════════════════════════════════════════════════════════════════════
// ███████╗██╗   ██╗███╗   ██╗████████╗██╗  ██╗     ██████╗ ███████╗███╗   ██╗
// ██╔════╝╚██╗ ██╔╝████╗  ██║╚══██╔══╝██║  ██║    ██╔════╝ ██╔════╝████╗  ██║
// ███████╗ ╚████╔╝ ██╔██╗ ██║   ██║   ███████║    ██║  ███╗█████╗  ██╔██╗ ██║
// ╚════██║  ╚██╔╝  ██║╚██╗██║   ██║   ██╔══██║    ██║   ██║██╔══╝  ██║╚██╗██║
// ███████║   ██║   ██║ ╚████║   ██║   ██║  ██║    ╚██████╔╝███████╗██║ ╚████║
// ╚══════╝   ╚═╝   ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝     ╚═════╝ ╚══════╝╚═╝  ╚═══╝
// ═══════════════════════════════════════════════════════════════════════════
// GEN BOOSTER COMMAND - Enterprise Edition
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { getServicesForPlan, generateAccount } = require('../../services/generationService');
const { checkCooldown, setCooldown, formatRemaining } = require('../../utils/cooldown');
const { isBooster } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('genb')
        .setDescription('💎 Generar una cuenta exclusiva para boosters')
        .addStringOption(option =>
            option
                .setName('servicio')
                .setDescription('Servicio exclusivo a generar')
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused().toLowerCase();
        const services = await getServicesForPlan('BOOSTER');

        const filtered = services
            .filter(s => s._count.accounts > 0)
            .filter(s =>
                s.displayName.toLowerCase().includes(focusedValue) ||
                s.name.toLowerCase().includes(focusedValue)
            )
            .slice(0, 25);

        await interaction.respond(
            filtered.map(service => {
                let prefix = '🎮';
                if (service.planType === 'BOOSTER') prefix = '💎';
                else if (service.planType === 'PREMIUM') prefix = '👑';

                return {
                    name: `${prefix} ${service.displayName} — ${service._count.accounts} disponibles`,
                    value: service.name,
                };
            })
        );
    },

    async execute(interaction, client) {
        // Real-time boost check
        if (!isBooster(interaction.member)) {
            return await interaction.reply({
                embeds: [embeds.boosterEmbed(
                    'Acceso Booster Requerido',
                    `💎 Este comando es exclusivo para **Nitro Boosters**.\n\n` +
                    `**Beneficios de Boostear:**\n\n` +
                    `> ✓ Acceso a TODOS los servicios\n` +
                    `> ✓ Cooldown ultra reducido (${config.cooldowns.booster / 1000}s)\n` +
                    `> ✓ Servicios exclusivos de booster\n` +
                    `> ✓ Rol exclusivo y badge\n` +
                    `> ✓ Soporte VIP prioritario\n\n` +
                    `💜 **¡Boostea el servidor para desbloquear!**`
                )],
                ephemeral: true,
            });
        }

        // Check cooldown
        const { onCooldown, remaining } = await checkCooldown(interaction.user.id, 'genb');

        if (onCooldown) {
            return await interaction.reply({
                embeds: [embeds.warningEmbed(
                    'Cooldown Activo',
                    `⏳ Espera **${formatRemaining(remaining)}** para tu próxima generación.`
                )],
                ephemeral: true,
            });
        }

        await interaction.deferReply({ ephemeral: true });

        const serviceName = interaction.options.getString('servicio');

        // Generate with BOOSTER (full) access
        const result = await generateAccount(interaction.user.id, serviceName, 'BOOSTER');

        if (!result.success) {
            const errorMessages = {
                service_not_found: '❌ El servicio no existe.',
                insufficient_plan: '🔒 Sin acceso a este servicio.',
                out_of_stock: '📦 Sin stock. Intenta más tarde.',
                database_error: '⚠️ Error del sistema.',
            };

            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error de Generación',
                    errorMessages[result.error] || 'Error desconocido.'
                )],
            });
        }

        // Set cooldown
        await setCooldown(interaction.user.id, 'genb', 'BOOSTER');

        // Create booster generation embed
        const genEmbed = embeds.generationEmbed(
            result.serviceName,
            result.account,
            result.remaining,
            'BOOSTER'
        );

        // Send via DM
        let dmSent = false;
        try {
            await interaction.user.send({ embeds: [genEmbed] });
            dmSent = true;
        } catch (error) { }

        // Post public announcement
        try {
            const announcementEmbed = embeds.generationAnnouncementEmbed(
                interaction.user,
                result.serviceName,
                interaction.guild,
                'BOOSTER'
            );
            await interaction.channel.send({ embeds: [announcementEmbed] });
        } catch (err) { }

        // Reply
        if (dmSent) {
            await interaction.editReply({
                embeds: [embeds.boosterEmbed(
                    'Cuenta Booster Generada',
                    `✅ Tu cuenta de **${result.serviceName}** fue enviada por DM.\n\n` +
                    `📦 **Stock:** \`${result.remaining}\`\n` +
                    `⏱️ **Siguiente:** <t:${Math.floor((Date.now() + config.cooldowns.booster) / 1000)}:R>\n\n` +
                    `💎 ¡Gracias por tu boost!`
                )],
            });
        } else {
            await interaction.editReply({ embeds: [genEmbed] });
        }
    },
};
