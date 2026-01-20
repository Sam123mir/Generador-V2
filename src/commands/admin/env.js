// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Env Command
// Display all server IDs for .env configuration
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { isOwner } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('env')
        .setDescription('📋 Mostrar todos los IDs del servidor para configuración .env')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        // Only owners can use this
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

        await interaction.deferReply({ ephemeral: true });

        const guild = interaction.guild;

        // ═══ COLLECT ROLES ═══
        const roles = guild.roles.cache
            .filter(r => r.id !== guild.id) // Exclude @everyone
            .sort((a, b) => b.position - a.position)
            .map(r => `ROLE_${r.name.replace(/[^\w]/g, '_').toUpperCase()}=${r.id}`)
            .join('\n');

        // ═══ COLLECT CHANNELS BY TYPE ═══
        const textChannels = guild.channels.cache
            .filter(c => c.type === ChannelType.GuildText)
            .map(c => {
                const safeName = c.name.replace(/[^\w]/g, '_').toUpperCase();
                return `CHANNEL_${safeName}=${c.id}`;
            })
            .join('\n');

        const voiceChannels = guild.channels.cache
            .filter(c => c.type === ChannelType.GuildVoice)
            .map(c => {
                const safeName = c.name.replace(/[^\w]/g, '_').toUpperCase();
                return `VOICE_${safeName}=${c.id}`;
            })
            .join('\n');

        const categories = guild.channels.cache
            .filter(c => c.type === ChannelType.GuildCategory)
            .map(c => {
                const safeName = c.name.replace(/[^\w]/g, '_').toUpperCase();
                return `CATEGORY_${safeName}=${c.id}`;
            })
            .join('\n');

        // ═══ KEY CHANNEL SUGGESTIONS ═══
        const keyChannels = [];

        // Find specific channels
        const genFree = guild.channels.cache.find(c => c.name.includes('gen-free'));
        const genPremium = guild.channels.cache.find(c => c.name.includes('gen-premium'));
        const genBooster = guild.channels.cache.find(c => c.name.includes('gen-booster'));
        const stockChannel = guild.channels.cache.find(c => c.name.includes('stock'));
        const logsChannel = guild.channels.cache.find(c => c.name.includes('logs'));
        const modChannel = guild.channels.cache.find(c => c.name.includes('moderación') || c.name.includes('moderacion'));
        const restockChannel = guild.channels.cache.find(c => c.name.includes('restock'));

        if (genFree) keyChannels.push(`CHANNEL_GEN_FREE=${genFree.id}`);
        if (genPremium) keyChannels.push(`CHANNEL_GEN_PREMIUM=${genPremium.id}`);
        if (genBooster) keyChannels.push(`CHANNEL_GEN_BOOSTER=${genBooster.id}`);
        if (stockChannel) keyChannels.push(`CHANNEL_STOCK=${stockChannel.id}`);
        if (logsChannel) keyChannels.push(`CHANNEL_LOGS=${logsChannel.id}`);
        if (modChannel) keyChannels.push(`CHANNEL_MODERATION=${modChannel.id}`);
        if (restockChannel) keyChannels.push(`CHANNEL_RESTOCK=${restockChannel.id}`);

        // ═══ KEY ROLE SUGGESTIONS ═══
        const keyRoles = [];

        const ownerRole = guild.roles.cache.find(r => r.name.includes('Owner'));
        const devRole = guild.roles.cache.find(r => r.name.includes('Developer') || r.name.includes('Dev'));
        const adminRole = guild.roles.cache.find(r => r.name.includes('Admin'));
        const premiumRole = guild.roles.cache.find(r => r.name.includes('Premium'));
        const boosterRole = guild.roles.cache.find(r => r.name.includes('Booster'));
        const freeRole = guild.roles.cache.find(r => r.name.includes('Usuario') && !r.name.includes('Sin'));
        const verifiedRole = guild.roles.cache.find(r => r.name.includes('Verificado') && !r.name.includes('Sin'));
        const unverifiedRole = guild.roles.cache.find(r => r.name.includes('Sin Verificar'));
        const restockPing = guild.roles.cache.find(r => r.name.includes('Restock') || r.name.includes('Ping'));

        if (ownerRole) keyRoles.push(`ROLE_OWNER=${ownerRole.id}`);
        if (devRole) keyRoles.push(`ROLE_DEV=${devRole.id}`);
        if (adminRole) keyRoles.push(`ROLE_ADMIN=${adminRole.id}`);
        if (premiumRole) keyRoles.push(`ROLE_PREMIUM=${premiumRole.id}`);
        if (boosterRole) keyRoles.push(`ROLE_BOOSTER=${boosterRole.id}`);
        if (freeRole) keyRoles.push(`ROLE_FREE=${freeRole.id}`);
        if (verifiedRole) keyRoles.push(`ROLE_VERIFIED=${verifiedRole.id}`);
        if (unverifiedRole) keyRoles.push(`ROLE_UNVERIFIED=${unverifiedRole.id}`);
        if (restockPing) keyRoles.push(`ROLE_RESTOCK_PING=${restockPing.id}`);

        // ═══ BUILD OUTPUT ═══
        const envConfig =
            `# ═══════════════════════════════════════════════════════════════
# SYNTH-GEN - Configuración del Servidor
# Generado: ${new Date().toLocaleString()}
# ═══════════════════════════════════════════════════════════════

# ═══ CONFIGURACIÓN CLAVE (COPIA ESTO) ═══
${keyRoles.join('\n')}

${keyChannels.join('\n')}

# ═══ TODOS LOS ROLES ═══
${roles}

# ═══ CANALES DE TEXTO ═══
${textChannels}

# ═══ CANALES DE VOZ ═══
${voiceChannels}

# ═══ CATEGORÍAS ═══
${categories}`;

        // Send as file since it might be long
        const buffer = Buffer.from(envConfig, 'utf-8');

        await interaction.editReply({
            embeds: [embeds.successEmbed(
                '📋 Configuración .env Generada',
                `Se han encontrado:\n\n` +
                `> 🎭 **${guild.roles.cache.size - 1}** roles\n` +
                `> 💬 **${guild.channels.cache.filter(c => c.type === ChannelType.GuildText).size}** canales de texto\n` +
                `> 🔊 **${guild.channels.cache.filter(c => c.type === ChannelType.GuildVoice).size}** canales de voz\n` +
                `> 📁 **${guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory).size}** categorías\n\n` +
                `📎 **Descarga el archivo adjunto** y copia los IDs que necesites a tu \`.env\``
            )],
            files: [{
                attachment: buffer,
                name: 'synth-gen-env-config.txt',
            }],
        });
    },
};
