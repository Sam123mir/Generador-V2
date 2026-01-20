// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Auto Roles Command
// Create reaction role panels for self-assignable roles
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const { isOwner, isStaff } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');
const prisma = require('../../database/prisma');
const logger = require('../../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autoroles')
        .setDescription('🎭 Crear panel de auto-roles con reacciones')
        .addSubcommand(subcommand =>
            subcommand
                .setName('pings')
                .setDescription('📢 Panel de roles de notificaciones/pings')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('custom')
                .setDescription('⚙️ Panel personalizado de roles')
                .addStringOption(option =>
                    option
                        .setName('titulo')
                        .setDescription('Título del panel')
                        .setRequired(true)
                )
                .addRoleOption(option =>
                    option
                        .setName('rol1')
                        .setDescription('Primer rol')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('emoji1')
                        .setDescription('Emoji para el primer rol')
                        .setRequired(true)
                )
                .addRoleOption(option =>
                    option
                        .setName('rol2')
                        .setDescription('Segundo rol (opcional)')
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option
                        .setName('emoji2')
                        .setDescription('Emoji para el segundo rol')
                        .setRequired(false)
                )
                .addRoleOption(option =>
                    option
                        .setName('rol3')
                        .setDescription('Tercer rol (opcional)')
                        .setRequired(false)
                )
                .addStringOption(option =>
                    option
                        .setName('emoji3')
                        .setDescription('Emoji para el tercer rol')
                        .setRequired(false)
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),

    async execute(interaction) {
        // Check permissions
        const isUserOwner = await isOwner(interaction.user.id);
        const isUserStaff = isStaff(interaction.member);

        if (!isUserOwner && !isUserStaff) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Sin Permisos',
                    '❌ Solo los administradores pueden usar este comando.'
                )],
                ephemeral: true,
            });
        }

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'pings') {
            await createPingsPanel(interaction);
        } else if (subcommand === 'custom') {
            await createCustomPanel(interaction);
        }
    },
};

/**
 * Create predefined pings panel
 */
async function createPingsPanel(interaction) {
    await interaction.deferReply({ ephemeral: true });

    // Define ping roles
    const pingRoles = [
        {
            id: config.roles.restockPing,
            name: 'Restock Ping',
            emoji: '📦',
            description: 'Notificaciones de nuevo stock',
        },
    ];

    // Create buttons for each role
    const buttons = pingRoles
        .filter(r => r.id) // Only include roles that exist in config
        .map(role =>
            new ButtonBuilder()
                .setCustomId(`autorole:${role.id}`)
                .setLabel(role.name)
                .setEmoji(role.emoji)
                .setStyle(ButtonStyle.Secondary)
        );

    if (buttons.length === 0) {
        return await interaction.editReply({
            embeds: [embeds.errorEmbed(
                'Sin Roles',
                '❌ No hay roles de ping configurados.\n\n' +
                'Configura `ROLE_RESTOCK_PING` en tu archivo `.env`'
            )],
        });
    }

    const row = new ActionRowBuilder().addComponents(buttons);

    // Create panel embed
    const panelEmbed = embeds.createEmbed({
        color: 0x5865F2,
        title: '🔔 PANEL DE NOTIFICACIONES',
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;34m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;34m║\u001b[0m   \u001b[1;37m📢 ROLES DE PING 📢\u001b[0m   \u001b[1;34m║\u001b[0m\n` +
            `\u001b[1;34m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n\n` +
            `Selecciona los roles de notificación que deseas recibir.\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            pingRoles
                .filter(r => r.id)
                .map(r => `${r.emoji} **${r.name}**\n> ${r.description}`)
                .join('\n\n') +
            `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `*Haz clic en un botón para añadir/quitar el rol*`,
        footer: {
            text: `${config.bot.name} • Auto-Roles`,
        },
    });

    // Send to channel
    await interaction.channel.send({
        embeds: [panelEmbed],
        components: [row]
    });

    await interaction.editReply({
        embeds: [embeds.successEmbed(
            '✅ Panel Creado',
            'El panel de auto-roles ha sido creado exitosamente.'
        )],
    });

    logger.info(`Auto-roles panel created by ${interaction.user.tag}`, 'autoroles');
}

/**
 * Create custom roles panel
 */
async function createCustomPanel(interaction) {
    await interaction.deferReply({ ephemeral: true });

    const titulo = interaction.options.getString('titulo');

    // Collect roles and emojis
    const roles = [];
    for (let i = 1; i <= 3; i++) {
        const role = interaction.options.getRole(`rol${i}`);
        const emoji = interaction.options.getString(`emoji${i}`);

        if (role && emoji) {
            roles.push({ role, emoji });
        }
    }

    if (roles.length === 0) {
        return await interaction.editReply({
            embeds: [embeds.errorEmbed(
                'Sin Roles',
                '❌ Debes especificar al menos un rol con su emoji.'
            )],
        });
    }

    // Create buttons
    const buttons = roles.map(({ role, emoji }) =>
        new ButtonBuilder()
            .setCustomId(`autorole:${role.id}`)
            .setLabel(role.name)
            .setEmoji(emoji)
            .setStyle(ButtonStyle.Secondary)
    );

    const row = new ActionRowBuilder().addComponents(buttons);

    // Create panel embed
    const panelEmbed = embeds.createEmbed({
        color: 0x5865F2,
        title: `🎭 ${titulo.toUpperCase()}`,
        description:
            `\`\`\`ansi\n` +
            `\u001b[1;35m╔══════════════════════════════════════╗\u001b[0m\n` +
            `\u001b[1;35m║\u001b[0m   \u001b[1;37m⚙️ SELECCIONA TUS ROLES ⚙️\u001b[0m   \u001b[1;35m║\u001b[0m\n` +
            `\u001b[1;35m╚══════════════════════════════════════╝\u001b[0m\n` +
            `\`\`\`\n\n` +
            `Haz clic en los botones para añadir o quitar roles.\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            roles.map(({ role, emoji }) => `${emoji} **${role.name}**`).join('\n\n') +
            `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `*Clic de nuevo para quitar el rol*`,
        footer: {
            text: `${config.bot.name} • Auto-Roles`,
        },
    });

    // Send to channel
    await interaction.channel.send({
        embeds: [panelEmbed],
        components: [row]
    });

    await interaction.editReply({
        embeds: [embeds.successEmbed(
            '✅ Panel Creado',
            `El panel "${titulo}" ha sido creado con ${roles.length} rol(es).`
        )],
    });

    logger.info(`Custom auto-roles panel "${titulo}" created by ${interaction.user.tag}`, 'autoroles');
}
