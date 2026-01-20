// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Giveaway Service
// Giveaway management
// ═══════════════════════════════════════════════════════════════

const prisma = require('../database/prisma');
const logger = require('../utils/logger');
const embeds = require('../utils/embedBuilder');

/**
 * Create a new giveaway
 */
async function createGiveaway(data) {
    return await prisma.giveaway.create({
        data: {
            messageId: data.messageId,
            channelId: data.channelId,
            title: data.title,
            prize: data.prize,
            winnersCount: data.winnersCount,
            endsAt: data.endsAt,
            createdById: data.createdById,
        }
    });
}

/**
 * Join a giveaway
 */
async function joinGiveaway(interaction, giveawayId) {
    try {
        const giveaway = await prisma.giveaway.findUnique({
            where: { id: giveawayId }
        });

        if (!giveaway) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'Este sorteo no existe.')],
                ephemeral: true,
            });
        }

        if (giveaway.ended) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'Este sorteo ya ha terminado.')],
                ephemeral: true,
            });
        }

        // Check if already participating
        const existing = await prisma.giveawayParticipant.findUnique({
            where: {
                giveawayId_userId: {
                    giveawayId: giveaway.id,
                    userId: interaction.user.id,
                }
            }
        });

        if (existing) {
            return await interaction.reply({
                embeds: [embeds.infoEmbed('Ya Participas', 'Ya estás participando en este sorteo.')],
                ephemeral: true,
            });
        }

        // Add participant
        await prisma.giveawayParticipant.create({
            data: {
                giveawayId: giveaway.id,
                userId: interaction.user.id,
            }
        });

        // Get updated count
        const participantCount = await prisma.giveawayParticipant.count({
            where: { giveawayId: giveaway.id }
        });

        // Update embed with new count
        try {
            const message = await interaction.channel.messages.fetch(giveaway.messageId);
            const updatedEmbed = embeds.giveawayEmbed(
                giveaway.title,
                giveaway.prize,
                giveaway.winnersCount,
                giveaway.endsAt,
                participantCount
            );
            await message.edit({ embeds: [updatedEmbed] });
        } catch (err) { }

        await interaction.reply({
            embeds: [embeds.successEmbed('¡Participación Registrada!', 'Has sido añadido al sorteo. ¡Buena suerte! 🍀')],
            ephemeral: true,
        });

    } catch (error) {
        logger.error(`Join giveaway failed: ${error.message}`, 'giveaway');
        await interaction.reply({
            embeds: [embeds.errorEmbed('Error', 'No se pudo registrar tu participación.')],
            ephemeral: true,
        });
    }
}

/**
 * End a giveaway and pick winners
 */
async function endGiveaway(client, giveawayId) {
    try {
        const giveaway = await prisma.giveaway.findUnique({
            where: { id: giveawayId },
            include: {
                participants: true,
            }
        });

        if (!giveaway || giveaway.ended) return;

        // Mark as ended
        await prisma.giveaway.update({
            where: { id: giveawayId },
            data: { ended: true }
        });

        // Pick winners
        const participants = giveaway.participants;
        const winnersCount = Math.min(giveaway.winnersCount, participants.length);
        const winners = [];

        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        for (let i = 0; i < winnersCount; i++) {
            winners.push(shuffled[i].userId);
        }

        // Update message
        try {
            const channel = await client.channels.fetch(giveaway.channelId);
            const message = await channel.messages.fetch(giveaway.messageId);

            const winnersText = winners.length > 0
                ? winners.map(id => `<@${id}>`).join(', ')
                : 'No hubo participantes';

            const endedEmbed = embeds.createEmbed({
                color: 0xE74C3C,
                title: `🎉 ${giveaway.title} - TERMINADO`,
                description: `**Premio:** ${giveaway.prize}\n\n**Ganador(es):** ${winnersText}`,
                fields: [
                    { name: 'Participantes', value: `${participants.length}`, inline: true },
                ],
            });

            await message.edit({ embeds: [endedEmbed], components: [] });

            // Announce winners
            if (winners.length > 0) {
                await channel.send({
                    content: `🎉 ¡Felicidades ${winnersText}! Han ganado **${giveaway.prize}**!`,
                });
            }
        } catch (err) {
            logger.error(`Failed to update giveaway message: ${err.message}`, 'giveaway');
        }

        logger.info(`Giveaway ${giveawayId} ended with ${winners.length} winners`, 'giveaway');

    } catch (error) {
        logger.error(`End giveaway failed: ${error.message}`, 'giveaway');
    }
}

/**
 * Reroll giveaway winners
 */
async function rerollGiveaway(giveawayId, client) {
    try {
        const giveaway = await prisma.giveaway.findUnique({
            where: { id: giveawayId },
            include: {
                participants: true,
            }
        });

        if (!giveaway || !giveaway.ended) return { success: false };

        const participants = giveaway.participants;
        if (participants.length === 0) return { success: false, error: 'no_participants' };

        const winnersCount = Math.min(giveaway.winnersCount, participants.length);
        const shuffled = [...participants].sort(() => Math.random() - 0.5);
        const winners = shuffled.slice(0, winnersCount).map(p => p.userId);

        return { success: true, winners };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

module.exports = {
    createGiveaway,
    joinGiveaway,
    endGiveaway,
    rerollGiveaway,
};
