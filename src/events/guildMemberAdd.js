// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Guild Member Add Event
// Welcome system with verification
// ═══════════════════════════════════════════════════════════════════════════

const { Events, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const embeds = require('../utils/embedBuilder');
const config = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
    name: Events.GuildMemberAdd,
    async execute(member) {
        try {
            // Assign unverified role
            if (config.roles.unverified) {
                try {
                    await member.roles.add(config.roles.unverified);
                    logger.info(`Assigned unverified role to ${member.user.tag}`, 'welcome');
                } catch (err) {
                    logger.warn(`Could not assign unverified role: ${err.message}`, 'welcome');
                }
            }

            // Find welcome channel (try to find one named 'bienvenidas' or 'welcome')
            let welcomeChannel = null;

            // Check if we have a configured welcome channel
            if (config.channels.welcome) {
                welcomeChannel = await member.guild.channels.fetch(config.channels.welcome).catch(() => null);
            }

            // Fallback: find by name
            if (!welcomeChannel) {
                welcomeChannel = member.guild.channels.cache.find(c =>
                    c.name.includes('bienvenid') ||
                    c.name.includes('welcome') ||
                    c.name.includes('verificar') ||
                    c.name.includes('verify')
                );
            }

            if (!welcomeChannel) {
                logger.warn('No welcome channel found', 'welcome');
                return;
            }

            // Create welcome embed
            const welcomeEmbed = embeds.createEmbed({
                color: 0x00FF88,
                author: {
                    name: `¡Bienvenido a ${member.guild.name}!`,
                    iconURL: member.guild.iconURL({ dynamic: true }),
                },
                title: '👋 ¡Un nuevo miembro ha llegado!',
                description:
                    `\`\`\`ansi\n` +
                    `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
                    `\u001b[1;32m║\u001b[0m     \u001b[1;37m🎉 BIENVENIDO AL SERVIDOR 🎉\u001b[0m     \u001b[1;32m║\u001b[0m\n` +
                    `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
                    `\`\`\`\n\n` +
                    `¡Hola ${member}! 👋\n\n` +
                    `Bienvenido a **${member.guild.name}**.\n\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                    `📋 **Para acceder al servidor:**\n\n` +
                    `> 1️⃣ Lee las reglas del servidor\n` +
                    `> 2️⃣ Presiona el botón **Verificarme** abajo\n` +
                    `> 3️⃣ Usa \`/register\` para registrarte\n` +
                    `> 4️⃣ ¡Comienza a generar con \`/gen\`!\n\n` +
                    `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
                thumbnail: member.user.displayAvatarURL({ dynamic: true, size: 256 }),
                fields: [
                    {
                        name: '👤 Usuario',
                        value: `\`${member.user.tag}\``,
                        inline: true,
                    },
                    {
                        name: '🆔 ID',
                        value: `\`${member.user.id}\``,
                        inline: true,
                    },
                    {
                        name: '👥 Miembro #',
                        value: `\`${member.guild.memberCount}\``,
                        inline: true,
                    },
                    {
                        name: '📅 Cuenta Creada',
                        value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`,
                        inline: true,
                    },
                ],
                footer: {
                    text: `${config.bot.name} • Sistema de Bienvenida`,
                    iconURL: member.guild.iconURL({ dynamic: true }),
                },
            });

            // Create verification button
            const verifyButton = new ButtonBuilder()
                .setCustomId(`verify:${member.id}`)
                .setLabel('✅ Verificarme')
                .setStyle(ButtonStyle.Success);

            const row = new ActionRowBuilder().addComponents(verifyButton);

            await welcomeChannel.send({
                content: `${member}`,
                embeds: [welcomeEmbed],
                components: [row]
            });

            logger.info(`Sent welcome message for ${member.user.tag}`, 'welcome');

        } catch (error) {
            logger.error(`Welcome event error: ${error.message}`, 'welcome');
            console.error(error);
        }
    },
};
