// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Grant Owner Command
// Grant bot owner permissions to a user
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { isOwner } = require('../../utils/permissions');
const prisma = require('../../database/prisma');
const embeds = require('../../utils/embedBuilder');
const logger = require('../../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('grantowner')
        .setDescription('🔐 Otorgar permisos de owner del bot')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuario a promover como owner')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        // Only existing owners can grant owner
        const callerIsOwner = await isOwner(interaction.user.id);

        if (!callerIsOwner) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Sin Permisos',
                    'Solo los owners del bot pueden usar este comando.'
                )],
                ephemeral: true,
            });
        }

        const targetUser = interaction.options.getUser('usuario');

        if (targetUser.bot) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed('Error', 'No puedes otorgar permisos a un bot.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply({ ephemeral: true });

        // Check if already owner
        const existingOwner = await prisma.owner.findUnique({
            where: { id: targetUser.id }
        });

        if (existingOwner) {
            return await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    'Ya es Owner',
                    `${targetUser} ya tiene permisos de owner del bot.`
                )],
            });
        }

        // Add as owner
        await prisma.owner.create({
            data: {
                id: targetUser.id,
                addedBy: interaction.user.id,
            }
        });

        // Also ensure they're registered as premium user
        await prisma.user.upsert({
            where: { id: targetUser.id },
            update: { plan: 'PREMIUM' },
            create: {
                id: targetUser.id,
                username: targetUser.username,
                plan: 'PREMIUM',
            }
        });

        logger.info(`Owner granted: ${targetUser.tag} by ${interaction.user.tag}`, 'admin');

        await interaction.editReply({
            embeds: [embeds.successEmbed(
                'Owner Otorgado',
                `✅ **${targetUser.tag}** ahora tiene permisos de owner del bot.\n\n` +
                `**Nuevos permisos:**\n` +
                `• Acceso a todos los comandos administrativos\n` +
                `• Gestión de owners\n` +
                `• Comandos de plantilla\n` +
                `• Gestión completa del bot`
            )],
        });
    },
};
