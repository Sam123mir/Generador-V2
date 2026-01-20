// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Register Command (Enterprise Edition)
// User registration with premium onboarding experience
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder } = require('discord.js');
const { registerUser, getUserProfile } = require('../../services/userService');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('register')
        .setDescription('📝 Registrarte en el sistema de SYNTH-GEN'),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        // Check if already registered
        const existing = await getUserProfile(interaction.user.id);

        if (existing) {
            return await interaction.editReply({
                embeds: [embeds.warningEmbed(
                    'Ya Registrado',
                    `✅ Ya tienes una cuenta registrada.\n\n` +
                    `> 📋 **Plan:** \`${existing.plan}\`\n` +
                    `> 📊 **Generaciones:** \`${existing.totalGenerations}\`\n` +
                    `> 📅 **Desde:** <t:${Math.floor(new Date(existing.registeredAt).getTime() / 1000)}:D>\n\n` +
                    `💡 Usa \`/perfil\` para ver tu perfil completo.`
                )],
            });
        }

        // Register user
        const result = await registerUser(
            interaction.user.id,
            interaction.user.username
        );

        if (!result.success) {
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error de Registro',
                    `❌ ${result.error || 'Error desconocido al registrar.'}`
                )],
            });
        }

        // Assign verified role if exists
        try {
            if (config.roles.verified) {
                await interaction.member.roles.add(config.roles.verified);
            }
            if (config.roles.free) {
                await interaction.member.roles.add(config.roles.free);
            }
        } catch (err) {
            // Can't assign roles
        }

        // Welcome embed
        const welcomeEmbed = embeds.createEmbed({
            color: 0x00FF88,
            author: {
                name: config.bot.name,
                iconURL: interaction.client.user.displayAvatarURL({ dynamic: true }),
            },
            title: '🎉 ¡BIENVENIDO A SYNTH-GEN!',
            description:
                `\`\`\`ansi\n` +
                `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
                `\u001b[1;32m║\u001b[0m    \u001b[1;37m✨ REGISTRO EXITOSO ✨\u001b[0m    \u001b[1;32m║\u001b[0m\n` +
                `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
                `\`\`\`\n` +
                `¡Hola **${interaction.user.username}**! 👋\n\n` +
                `Tu cuenta ha sido creada exitosamente.\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
            fields: [
                {
                    name: '📋 Tu Plan',
                    value: `\`\`\`\n🆓 FREE\n\`\`\``,
                    inline: true,
                },
                {
                    name: '⏱️ Cooldown',
                    value: `\`\`\`\n${config.cooldowns.free / 1000}s\n\`\`\``,
                    inline: true,
                },
                {
                    name: '📊 Generaciones',
                    value: `\`\`\`\n0\n\`\`\``,
                    inline: true,
                },
                {
                    name: '🚀 Primeros Pasos',
                    value:
                        `> 📦 \`/stock\` — Ver servicios disponibles\n` +
                        `> 🎮 \`/gen\` — Generar tu primera cuenta\n` +
                        `> 📋 \`/perfil\` — Ver tu perfil\n` +
                        `> 🏆 \`/top\` — Ver ranking de generadores`,
                    inline: false,
                },
                {
                    name: '💎 Mejora tu Experiencia',
                    value:
                        `> 👑 **Premium** — Acceso a más servicios + cooldown reducido\n` +
                        `> 💎 **Boostear** — Acceso TOTAL + servicios exclusivos`,
                    inline: false,
                },
            ],
            footer: {
                text: `${config.bot.name} • ¡Disfruta generando! 🚀`,
                iconURL: interaction.guild.iconURL({ dynamic: true }),
            },
        });

        await interaction.editReply({ embeds: [welcomeEmbed] });
    },
};
