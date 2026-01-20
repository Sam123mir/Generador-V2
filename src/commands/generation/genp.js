// ═══════════════════════════════════════════════════════════════════════════
// ███████╗██╗   ██╗███╗   ██╗████████╗██╗  ██╗     ██████╗ ███████╗███╗   ██╗
// ██╔════╝╚██╗ ██╔╝████╗  ██║╚══██╔══╝██║  ██║    ██╔════╝ ██╔════╝████╗  ██║
// ███████╗ ╚████╔╝ ██╔██╗ ██║   ██║   ███████║    ██║  ███╗█████╗  ██╔██╗ ██║
// ╚════██║  ╚██╔╝  ██║╚██╗██║   ██║   ██╔══██║    ██║   ██║██╔══╝  ██║╚██╗██║
// ███████║   ██║   ██║ ╚████║   ██║   ██║  ██║    ╚██████╔╝███████╗██║ ╚████║
// ╚══════╝   ╚═╝   ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝     ╚═════╝ ╚══════╝╚═╝  ╚═══╝
// ═══════════════════════════════════════════════════════════════════════════
// GEN PREMIUM COMMAND - Enterprise Edition
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { getServicesForPlan, generateAccount } = require('../../services/generationService');
const { checkCooldown, setCooldown, formatRemaining } = require('../../utils/cooldown');
const { isPremium } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('genp')
        .setDescription('👑 Generar una cuenta premium exclusiva')
        .addStringOption(option =>
            option
                .setName('servicio')
                .setDescription('Servicio premium a generar')
                .setRequired(true)
                .setAutocomplete(true)
        ),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused().toLowerCase();
        const services = await getServicesForPlan('PREMIUM');

        const filtered = services
            .filter(s => s._count.accounts > 0)
            .filter(s =>
                s.displayName.toLowerCase().includes(focusedValue) ||
                s.name.toLowerCase().includes(focusedValue)
            )
            .slice(0, 25);

        await interaction.respond(
            filtered.map(service => ({
                name: `${service.planType === 'PREMIUM' ? '👑' : '🎮'} ${service.displayName} — ${service._count.accounts} disponibles`,
                value: service.name,
            }))
        );
    },

    async execute(interaction, client) {
        const userData = interaction.userData;

        // Check premium access
        if (!isPremium(userData) && userData?.plan !== 'BOOSTER') {
            return await interaction.reply({
                embeds: [embeds.premiumEmbed(
                    'Acceso Premium Requerido',
                    `🔒 Este comando es exclusivo para usuarios **Premium**.\n\n` +
                    `**¿Cómo obtener Premium?**\n\n` +
                    `> 🔑 Reclama una clave con \`/claim [key]\`\n` +
                    `> 💎 Boostea el servidor\n` +
                    `> 💬 Contacta a un administrador\n\n` +
                    `**Beneficios Premium:**\n` +
                    `> ✓ Acceso a servicios exclusivos\n` +
                    `> ✓ Cooldown reducido (${config.cooldowns.premium / 1000}s)\n` +
                    `> ✓ Soporte prioritario`
                )],
                ephemeral: true,
            });
        }

        // Check cooldown
        const { onCooldown, remaining } = await checkCooldown(interaction.user.id, 'genp');

        if (onCooldown) {
            return await interaction.reply({
                embeds: [embeds.warningEmbed(
                    'Cooldown Activo',
                    `⏳ Espera **${formatRemaining(remaining)}** para tu próxima generación premium.`
                )],
                ephemeral: true,
            });
        }

        await interaction.deferReply({ ephemeral: true });

        const serviceName = interaction.options.getString('servicio');

        // Generate with PREMIUM access
        const result = await generateAccount(interaction.user.id, serviceName, 'PREMIUM');

        if (!result.success) {
            const errorMessages = {
                service_not_found: '❌ El servicio solicitado no existe.',
                insufficient_plan: '🔒 No tienes acceso a este servicio.',
                out_of_stock: '📦 Sin stock disponible. Intenta más tarde.',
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
        await setCooldown(interaction.user.id, 'genp', 'PREMIUM');

        // Create premium generation embed
        const genEmbed = embeds.generationEmbed(
            result.serviceName,
            result.account,
            result.remaining,
            'PREMIUM'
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
                'PREMIUM'
            );
            await interaction.channel.send({ embeds: [announcementEmbed] });
        } catch (err) { }

        // Reply
        if (dmSent) {
            await interaction.editReply({
                embeds: [embeds.premiumEmbed(
                    'Cuenta Premium Generada',
                    `✅ Tu cuenta de **${result.serviceName}** fue enviada por DM.\n\n` +
                    `📦 **Stock:** \`${result.remaining}\`\n` +
                    `⏱️ **Siguiente:** <t:${Math.floor((Date.now() + config.cooldowns.premium) / 1000)}:R>`
                )],
            });
        } else {
            await interaction.editReply({ embeds: [genEmbed] });
        }
    },
};
