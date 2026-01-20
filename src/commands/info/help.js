// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Help Command (Enterprise Edition)
// Interactive help menu with all commands
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

const COMMAND_CATEGORIES = {
    user: {
        emoji: '👤',
        name: 'Usuario',
        description: 'Comandos de usuario y perfil',
        commands: [
            { name: '/register', description: 'Registrarte en el sistema' },
            { name: '/perfil', description: 'Ver tu perfil o el de otro usuario' },
            { name: '/claim', description: 'Reclamar una clave premium' },
        ],
    },
    generation: {
        emoji: '🎮',
        name: 'Generación',
        description: 'Genera cuentas de diferentes servicios',
        commands: [
            { name: '/gen', description: 'Generar una cuenta gratuita' },
            { name: '/genp', description: 'Generar una cuenta premium (requiere Premium)' },
            { name: '/genb', description: 'Generar una cuenta exclusiva (requiere Boost)' },
        ],
    },
    info: {
        emoji: '📊',
        name: 'Información',
        description: 'Estadísticas y datos del servidor',
        commands: [
            { name: '/stock', description: 'Ver inventario de cuentas disponibles' },
            { name: '/stats', description: 'Ver estadísticas del bot' },
            { name: '/top', description: 'Ver ranking de generadores' },
            { name: '/server', description: 'Ver información del servidor' },
            { name: '/pingbot', description: 'Ver latencia del bot' },
        ],
    },
    premium: {
        emoji: '👑',
        name: 'Premium',
        description: 'Gestión de premium (Solo Staff)',
        commands: [
            { name: '/addp', description: 'Añadir premium a un usuario' },
            { name: '/removep', description: 'Quitar premium a un usuario' },
            { name: '/genk', description: 'Generar claves premium' },
        ],
    },
    moderation: {
        emoji: '🛡️',
        name: 'Moderación',
        description: 'Comandos de moderación (Solo Staff)',
        commands: [
            { name: '/ban', description: 'Banear a un usuario' },
            { name: '/kick', description: 'Expulsar a un usuario' },
            { name: '/warn', description: 'Advertir a un usuario' },
            { name: '/mute', description: 'Silenciar a un usuario' },
        ],
    },
    admin: {
        emoji: '⚡',
        name: 'Administración',
        description: 'Comandos de administración (Solo Owner)',
        commands: [
            { name: '/restock', description: 'Añadir cuentas al sistema' },
            { name: '/plantilla', description: 'Crear estructura del servidor' },
            { name: '/grantowner', description: 'Otorgar permisos de owner' },
            { name: '/env', description: 'Ver IDs del servidor' },
        ],
    },
    fun: {
        emoji: '🎉',
        name: 'Diversión',
        description: 'Comandos de entretenimiento',
        commands: [
            { name: '/giveaway', description: 'Crear un sorteo' },
        ],
    },
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('❓ Ver todos los comandos disponibles'),

    async execute(interaction) {
        const categories = Object.entries(COMMAND_CATEGORIES);

        // Build main help embed
        const mainEmbed = embeds.createEmbed({
            color: 0x5865F2,
            author: {
                name: config.bot.name,
                iconURL: interaction.client.user.displayAvatarURL({ dynamic: true }),
            },
            title: '❓ CENTRO DE AYUDA',
            description:
                `\`\`\`ansi\n` +
                `\u001b[1;35m╔══════════════════════════════════════╗\u001b[0m\n` +
                `\u001b[1;35m║\u001b[0m     \u001b[1;37m📚 GUÍA DE COMANDOS 📚\u001b[0m     \u001b[1;35m║\u001b[0m\n` +
                `\u001b[1;35m╚══════════════════════════════════════╝\u001b[0m\n` +
                `\`\`\`\n` +
                `> Selecciona una categoría del menú para\n` +
                `> ver los comandos disponibles.\n\n` +
                `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
                categories.map(([key, cat]) =>
                    `${cat.emoji} **${cat.name}** — ${cat.description}`
                ).join('\n') +
                `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
            fields: [
                {
                    name: '🔗 Links Rápidos',
                    value:
                        `> 📝 \`/register\` — Comenzar a usar el bot\n` +
                        `> 🎮 \`/gen\` — Generar tu primera cuenta\n` +
                        `> 📦 \`/stock\` — Ver servicios disponibles`,
                    inline: false,
                },
            ],
            footer: {
                text: `${config.bot.name} • Selecciona una categoría abajo`,
                iconURL: interaction.guild.iconURL({ dynamic: true }),
            },
        });

        // Build select menu
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('help_category')
            .setPlaceholder('📂 Selecciona una categoría...')
            .addOptions(
                categories.map(([key, cat]) => ({
                    label: cat.name,
                    description: cat.description,
                    value: key,
                    emoji: cat.emoji,
                }))
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        await interaction.reply({
            embeds: [mainEmbed],
            components: [row],
        });
    },
};
