// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Interaction Create Event
// Handles all slash command interactions
// ═══════════════════════════════════════════════════════════════

const { Events, InteractionType } = require('discord.js');
const logger = require('../utils/logger');
const embeds = require('../utils/embedBuilder');
const { requireRegistration } = require('../utils/permissions');
const prisma = require('../database/prisma');

// Commands that don't require registration
const PUBLIC_COMMANDS = ['register', 'pingbot', 'server', 'stock', 'stockp', 'stockb', 'help', 'top'];

// Pagination cache (stores current page for each user's message)
const paginationCache = new Map();

/**
 * Handle stock pagination buttons
 */
async function handleStockPagination(interaction, customId) {
    const parts = customId.split('_');
    const stockType = parts[1]; // free, premium, or booster
    const action = parts[2]; // first, prev, next, last, page

    if (action === 'page') return; // Page button is disabled

    // Get the message reference for this pagination
    const cacheKey = `${interaction.message.id}`;
    let currentPage = paginationCache.get(cacheKey) || 0;

    // Get services based on stock type
    let services;
    const ITEMS_PER_PAGE = 10;

    if (stockType === 'free') {
        services = await prisma.service.findMany({
            where: { planType: 'FREE', isActive: true },
            include: { _count: { select: { accounts: { where: { used: false } } } } },
            orderBy: { displayName: 'asc' }
        });
    } else if (stockType === 'premium') {
        services = await prisma.service.findMany({
            where: { planType: 'PREMIUM', isActive: true },
            include: { _count: { select: { accounts: { where: { used: false } } } } },
            orderBy: { displayName: 'asc' }
        });
    } else if (stockType === 'booster') {
        services = await prisma.service.findMany({
            where: { planType: 'BOOSTER', isActive: true },
            include: { _count: { select: { accounts: { where: { used: false } } } } },
            orderBy: { displayName: 'asc' }
        });
    }

    const totalPages = Math.ceil(services.length / ITEMS_PER_PAGE);

    // Calculate new page
    switch (action) {
        case 'first': currentPage = 0; break;
        case 'prev': currentPage = Math.max(0, currentPage - 1); break;
        case 'next': currentPage = Math.min(totalPages - 1, currentPage + 1); break;
        case 'last': currentPage = totalPages - 1; break;
    }

    paginationCache.set(cacheKey, currentPage);

    // Get the appropriate embed creator
    let embed;
    if (stockType === 'free') {
        const { createStockEmbed, createPaginationRow } = require('../commands/info/stock');
        embed = createStockEmbed(services, currentPage, interaction.guild, 'FREE');
        await interaction.update({
            embeds: [embed],
            components: [createPaginationRow(currentPage, totalPages, 'stock_free')]
        });
    } else if (stockType === 'premium') {
        const { createPremiumStockEmbed, createPaginationRow } = require('../commands/info/stockp');
        embed = createPremiumStockEmbed(services, currentPage, interaction.guild);
        await interaction.update({
            embeds: [embed],
            components: [createPaginationRow(currentPage, totalPages, 'stock_premium')]
        });
    } else if (stockType === 'booster') {
        const { createBoosterStockEmbed, createPaginationRow } = require('../commands/info/stockb');
        embed = createBoosterStockEmbed(services, currentPage, interaction.guild);
        await interaction.update({
            embeds: [embed],
            components: [createPaginationRow(currentPage, totalPages, 'stock_booster')]
        });
    }
}

/**
 * Handle verification button press
 */
async function handleVerification(interaction, customId) {
    const targetUserId = customId.split(':')[1];

    // Check if the button is for this user
    if (interaction.user.id !== targetUserId) {
        return await interaction.reply({
            embeds: [embeds.errorEmbed(
                'No Autorizado',
                '❌ Este botón de verificación no es para ti.\n\n' +
                'Espera tu propio mensaje de bienvenida para verificarte.'
            )],
            ephemeral: true,
        });
    }

    try {
        const member = interaction.member;
        const config = require('../config/config');

        // Remove unverified role and add verified role
        const rolesChanged = [];

        if (config.roles.unverified) {
            try {
                await member.roles.remove(config.roles.unverified);
                rolesChanged.push('Removido: Sin Verificar');
            } catch (e) { }
        }

        if (config.roles.verified) {
            try {
                await member.roles.add(config.roles.verified);
                rolesChanged.push('Añadido: Verificado');
            } catch (e) { }
        }

        if (config.roles.free) {
            try {
                await member.roles.add(config.roles.free);
                rolesChanged.push('Añadido: Usuario Free');
            } catch (e) { }
        }

        // Success response
        const successEmbed = embeds.createEmbed({
            color: 0x00FF88,
            title: '✅ ¡Verificación Exitosa!',
            description:
                `\`\`\`ansi\n` +
                `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
                `\u001b[1;32m║\u001b[0m     \u001b[1;37m🎉 ¡BIENVENIDO! 🎉\u001b[0m     \u001b[1;32m║\u001b[0m\n` +
                `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
                `\`\`\`\n\n` +
                `¡Hola **${member.user.username}**! 👋\n\n` +
                `Has sido verificado exitosamente.\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                `📋 **Siguientes pasos:**\n\n` +
                `> 1️⃣ Usa \`/register\` para crear tu cuenta\n` +
                `> 2️⃣ Ve el stock con \`/stock\`\n` +
                `> 3️⃣ Genera cuentas con \`/gen [servicio]\`\n\n` +
                `¡Disfruta del servidor! 🚀`,
            footer: { text: `${config.bot.name} • Sistema de Verificación` },
        });

        await interaction.reply({ embeds: [successEmbed], ephemeral: true });

        logger.info(`User ${member.user.tag} verified successfully`, 'verification');

    } catch (error) {
        logger.error(`Verification error: ${error.message}`, 'verification');
        await interaction.reply({
            embeds: [embeds.errorEmbed(
                'Error de Verificación',
                '❌ Hubo un error al verificarte. Contacta a un administrador.'
            )],
            ephemeral: true,
        });
    }
}

/**
 * Handle auto-role button press (toggle role)
 */
async function handleAutoRole(interaction, customId) {
    const roleId = customId.split(':')[1];

    try {
        const member = interaction.member;
        const role = interaction.guild.roles.cache.get(roleId);

        if (!role) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Rol No Encontrado',
                    '❌ El rol ya no existe o no está disponible.'
                )],
                ephemeral: true,
            });
        }

        // Check if bot can manage this role
        const botMember = interaction.guild.members.me;
        if (role.position >= botMember.roles.highest.position) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Sin Permisos',
                    '❌ No puedo gestionar este rol porque está por encima de mi rol más alto.'
                )],
                ephemeral: true,
            });
        }

        // Toggle role
        const hasRole = member.roles.cache.has(roleId);

        if (hasRole) {
            await member.roles.remove(roleId);
            await interaction.reply({
                embeds: [embeds.createEmbed({
                    color: 0xFF6B6B,
                    title: '➖ Rol Removido',
                    description: `Se ha quitado el rol **${role.name}**`,
                    footer: { text: 'Haz clic de nuevo para añadirlo' },
                })],
                ephemeral: true,
            });
            logger.info(`User ${member.user.tag} removed role ${role.name}`, 'autoroles');
        } else {
            await member.roles.add(roleId);
            await interaction.reply({
                embeds: [embeds.createEmbed({
                    color: 0x00FF88,
                    title: '➕ Rol Añadido',
                    description: `Se ha añadido el rol **${role.name}**`,
                    footer: { text: 'Haz clic de nuevo para quitarlo' },
                })],
                ephemeral: true,
            });
            logger.info(`User ${member.user.tag} added role ${role.name}`, 'autoroles');
        }

    } catch (error) {
        logger.error(`Auto-role error: ${error.message}`, 'autoroles');
        await interaction.reply({
            embeds: [embeds.errorEmbed(
                'Error',
                '❌ Hubo un error al modificar tu rol. Contacta a un administrador.'
            )],
            ephemeral: true,
        });
    }
}

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction, client) {
        // Handle slash commands
        if (interaction.isChatInputCommand()) {
            const command = client.commands.get(interaction.commandName);

            if (!command) {
                logger.warn(`Unknown command: ${interaction.commandName}`, 'command');
                return;
            }

            // Check if registration is required
            if (!PUBLIC_COMMANDS.includes(interaction.commandName)) {
                const userData = await requireRegistration(interaction);

                if (!userData) {
                    await interaction.reply({
                        embeds: [embeds.errorEmbed(
                            'No Registrado',
                            'Debes registrarte primero usando `/register` para usar este comando.'
                        )],
                        ephemeral: true,
                    });
                    return;
                }

                if (userData.blocked) {
                    const reason = userData.reason === 'scammer'
                        ? 'Has sido marcado como **estafador** y tienes el acceso bloqueado permanentemente.'
                        : 'Has sido **baneado** del sistema.';

                    await interaction.reply({
                        embeds: [embeds.errorEmbed('Acceso Bloqueado', reason)],
                        ephemeral: true,
                    });
                    return;
                }

                // Attach user data to interaction for use in command
                interaction.userData = userData;
            }

            try {
                logger.command(interaction.user.id, interaction.commandName,
                    Object.fromEntries(interaction.options.data.map(opt => [opt.name, opt.value])));

                await command.execute(interaction, client);
            } catch (error) {
                logger.error(`Command error (${interaction.commandName}): ${error.message}`, 'command');
                console.error(error);

                const errorResponse = {
                    embeds: [embeds.errorEmbed(
                        'Error',
                        'Ocurrió un error al ejecutar este comando. Por favor, intenta de nuevo.'
                    )],
                    ephemeral: true,
                };

                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(errorResponse);
                } else {
                    await interaction.reply(errorResponse);
                }
            }
        }

        // Handle autocomplete
        if (interaction.type === InteractionType.ApplicationCommandAutocomplete) {
            const command = client.commands.get(interaction.commandName);

            if (!command || !command.autocomplete) return;

            try {
                await command.autocomplete(interaction, client);
            } catch (error) {
                logger.error(`Autocomplete error (${interaction.commandName}): ${error.message}`, 'command');
            }
        }

        // Handle button interactions
        if (interaction.isButton()) {
            try {
                const customId = interaction.customId;

                // Handle giveaway participation
                if (customId.startsWith('giveaway_join:')) {
                    const giveawayId = parseInt(customId.split(':')[1]);
                    const { joinGiveaway } = require('../services/giveawayService');
                    await joinGiveaway(interaction, giveawayId);
                    return;
                }

                // Handle stock pagination
                if (customId.startsWith('stock_')) {
                    await handleStockPagination(interaction, customId);
                    return;
                }

                // Handle verification button
                if (customId.startsWith('verify:')) {
                    await handleVerification(interaction, customId);
                    return;
                }

                // Handle auto-role buttons
                if (customId.startsWith('autorole:')) {
                    await handleAutoRole(interaction, customId);
                    return;
                }

                // Other button handlers can be added here
                logger.debug(`Unhandled button interaction: ${customId}`, 'interaction');
            } catch (error) {
                logger.error(`Button error: ${error.message}`, 'interaction');
                if (!interaction.replied) {
                    await interaction.reply({
                        embeds: [embeds.errorEmbed('Error', 'Ocurrió un error al procesar esta acción.')],
                        ephemeral: true,
                    });
                }
            }
        }

        // Handle select menu interactions
        if (interaction.isStringSelectMenu()) {
            try {
                const [action, ...args] = interaction.customId.split(':');

                // Select menu handlers can be added here
                logger.debug(`Unhandled select menu: ${interaction.customId}`, 'interaction');
            } catch (error) {
                logger.error(`Select menu error: ${error.message}`, 'interaction');
            }
        }

        // Handle modal submissions
        if (interaction.isModalSubmit()) {
            try {
                const [action, ...args] = interaction.customId.split(':');

                // Modal handlers can be added here
                logger.debug(`Unhandled modal: ${interaction.customId}`, 'interaction');
            } catch (error) {
                logger.error(`Modal error: ${error.message}`, 'interaction');
            }
        }
    },
};
