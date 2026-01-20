// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Guild Member Update Event
// Handles boost detection and anti-abuse system
// ═══════════════════════════════════════════════════════════════

const { Events } = require('discord.js');
const prisma = require('../database/prisma');
const config = require('../config/config');
const logger = require('../utils/logger');
const embeds = require('../utils/embedBuilder');

module.exports = {
    name: Events.GuildMemberUpdate,
    async execute(oldMember, newMember, client) {
        // Check if boost status changed
        const wasBoosting = oldMember.premiumSince !== null;
        const isBoosting = newMember.premiumSince !== null;

        // User started boosting
        if (!wasBoosting && isBoosting) {
            await handleBoostStart(newMember, client);
        }

        // User stopped boosting
        if (wasBoosting && !isBoosting) {
            await handleBoostEnd(oldMember, newMember, client);
        }
    },
};

/**
 * Handle when user starts boosting
 */
async function handleBoostStart(member, client) {
    logger.boost(member.id, 'STARTED');

    try {
        // Upsert user in database
        await prisma.user.upsert({
            where: { id: member.id },
            update: {
                plan: 'BOOSTER',
                boostCount: { increment: 1 },
            },
            create: {
                id: member.id,
                username: member.user.username,
                plan: 'BOOSTER',
                boostCount: 1,
            },
        });

        // Assign booster role
        if (config.roles.booster) {
            try {
                await member.roles.add(config.roles.booster);
            } catch (err) {
                logger.error(`Failed to add booster role: ${err.message}`, 'boost');
            }
        }

        // Remove free role if exists
        if (config.roles.free && member.roles.cache.has(config.roles.free)) {
            try {
                await member.roles.remove(config.roles.free);
            } catch (err) {
                logger.debug(`Failed to remove free role: ${err.message}`, 'boost');
            }
        }

        // Send thank you message
        try {
            const thankYouEmbed = embeds.boosterEmbed(
                '¡Gracias por Boostear!',
                `¡Muchas gracias por apoyar el servidor con tu boost, ${member}!\n\n` +
                `🎁 **Beneficios desbloqueados:**\n` +
                `• Acceso a generadores exclusivos\n` +
                `• Cooldown reducido de 30 segundos\n` +
                `• Rol exclusivo de Booster\n` +
                `• Acceso a canales VIP\n\n` +
                `¡Disfruta de tus beneficios!`
            );

            await member.send({ embeds: [thankYouEmbed] }).catch(() => {
                // User has DMs disabled, ignore
            });
        } catch (err) {
            logger.debug(`Could not send DM to ${member.id}`, 'boost');
        }

        // Log to boost channel if configured
        if (config.channels.logs) {
            try {
                const channel = await client.channels.fetch(config.channels.logs);
                if (channel) {
                    await channel.send({
                        embeds: [embeds.successEmbed(
                            'Nuevo Boost',
                            `${member} ha empezado a boostear el servidor 💎`
                        )],
                    });
                }
            } catch (err) {
                logger.debug(`Could not send to logs channel: ${err.message}`, 'boost');
            }
        }
    } catch (error) {
        logger.error(`Boost start handling failed: ${error.message}`, 'boost');
    }
}

/**
 * Handle when user stops boosting
 */
async function handleBoostEnd(oldMember, newMember, client) {
    logger.boost(newMember.id, 'ENDED');

    try {
        // Get user data
        const userData = await prisma.user.findUnique({
            where: { id: newMember.id },
        });

        if (!userData) return;

        // Check if this might be boost abuse (removed boost manually)
        // We consider it abuse if:
        // 1. User had premium/booster status recently
        // 2. Boost was removed before reasonable time (e.g., less than 7 days)
        const boostDuration = oldMember.premiumSince
            ? Date.now() - oldMember.premiumSince.getTime()
            : 0;

        const minBoostDuration = 7 * 24 * 60 * 60 * 1000; // 7 days
        const isEarlyRemoval = boostDuration < minBoostDuration && boostDuration > 0;

        if (isEarlyRemoval) {
            // Increment abuse counter
            const updatedUser = await prisma.user.update({
                where: { id: newMember.id },
                data: {
                    boostAbuses: { increment: 1 },
                },
            });

            const abuseCount = updatedUser.boostAbuses;
            const maxAbuses = config.antiAbuse.boostAbuseWarnings;

            if (abuseCount >= maxAbuses) {
                // Ban the user
                await prisma.user.update({
                    where: { id: newMember.id },
                    data: {
                        isBanned: true,
                        isScammer: true,
                        banReason: 'Abuso de sistema de boost',
                    },
                });

                // Try to ban from server
                try {
                    await newMember.ban({ reason: 'Abuso repetido del sistema de boost - Marcado como estafador' });
                    logger.moderation('SYSTEM', 'BAN', newMember.id, 'Boost abuse - auto ban');
                } catch (err) {
                    logger.error(`Failed to ban boost abuser: ${err.message}`, 'boost');
                }

                // Log the action
                if (config.channels.moderation) {
                    try {
                        const channel = await client.channels.fetch(config.channels.moderation);
                        if (channel) {
                            await channel.send({
                                embeds: [embeds.errorEmbed(
                                    'Ban Automático - Abuso de Boost',
                                    `${newMember.user.tag} (${newMember.id}) ha sido baneado automáticamente por abuso del sistema de boost.\n\n` +
                                    `**Incidentes de abuso:** ${abuseCount}\n` +
                                    `**Estado:** Marcado como estafador`
                                )],
                            });
                        }
                    } catch (err) {
                        logger.debug(`Could not send to moderation channel`, 'boost');
                    }
                }
            } else {
                // Warn the user
                await prisma.user.update({
                    where: { id: newMember.id },
                    data: {
                        warnings: { increment: 1 },
                    },
                });

                // Try to DM warning
                try {
                    await newMember.send({
                        embeds: [embeds.warningEmbed(
                            'Advertencia - Abuso de Boost',
                            `⚠️ **Advertencia ${abuseCount}/${maxAbuses}**\n\n` +
                            `Se ha detectado que has removido tu boost prematuramente. ` +
                            `Esto se considera abuso del sistema.\n\n` +
                            `**Si continúas con este comportamiento serás baneado permanentemente y marcado como estafador.**`
                        )],
                    });
                } catch (err) {
                    // DMs disabled
                }
            }
        }

        // Revert to FREE plan (unless has active premium)
        const hasPremium = userData.plan === 'PREMIUM' &&
            userData.premiumExpiry &&
            new Date(userData.premiumExpiry) > new Date();

        if (!hasPremium) {
            await prisma.user.update({
                where: { id: newMember.id },
                data: { plan: 'FREE' },
            });
        }

        // Remove booster role
        if (config.roles.booster && newMember.roles.cache.has(config.roles.booster)) {
            try {
                await newMember.roles.remove(config.roles.booster);
            } catch (err) {
                logger.debug(`Failed to remove booster role: ${err.message}`, 'boost');
            }
        }

        // Add free role if not premium
        if (!hasPremium && config.roles.free) {
            try {
                await newMember.roles.add(config.roles.free);
            } catch (err) {
                logger.debug(`Failed to add free role: ${err.message}`, 'boost');
            }
        }

    } catch (error) {
        logger.error(`Boost end handling failed: ${error.message}`, 'boost');
    }
}
