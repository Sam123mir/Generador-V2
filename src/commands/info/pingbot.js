// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - PingBot Command
// Display bot status and latency
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, version: djsVersion } = require('discord.js');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('pingbot')
        .setDescription('🏓 Ver latencia y estado del bot'),

    async execute(interaction, client) {
        const sent = await interaction.deferReply({ fetchReply: true });

        const roundtripLatency = sent.createdTimestamp - interaction.createdTimestamp;
        const wsLatency = client.ws.ping;

        // Get uptime
        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor((uptime % 86400) / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const seconds = Math.floor(uptime % 60);
        const uptimeString = `${days}d ${hours}h ${minutes}m ${seconds}s`;

        // Get memory usage
        const memoryUsage = process.memoryUsage();
        const usedMemory = Math.round(memoryUsage.heapUsed / 1024 / 1024);
        const totalMemory = Math.round(memoryUsage.heapTotal / 1024 / 1024);

        // Status indicator
        const getStatusEmoji = (latency) => {
            if (latency < 100) return '🟢';
            if (latency < 200) return '🟡';
            return '🔴';
        };

        const pingEmbed = embeds.createEmbed({
            color: wsLatency < 100 ? config.colors.success : wsLatency < 200 ? config.colors.warning : config.colors.error,
            title: '🏓 Pong!',
            fields: [
                {
                    name: '📡 Latencia WebSocket',
                    value: `${getStatusEmoji(wsLatency)} \`${wsLatency}ms\``,
                    inline: true
                },
                {
                    name: '⏱️ Latencia API',
                    value: `${getStatusEmoji(roundtripLatency)} \`${roundtripLatency}ms\``,
                    inline: true
                },
                {
                    name: '⏰ Uptime',
                    value: `\`${uptimeString}\``,
                    inline: true
                },
                {
                    name: '💾 Memoria',
                    value: `\`${usedMemory}MB / ${totalMemory}MB\``,
                    inline: true
                },
                {
                    name: '📦 Node.js',
                    value: `\`${process.version}\``,
                    inline: true
                },
                {
                    name: '🤖 Discord.js',
                    value: `\`v${djsVersion}\``,
                    inline: true
                },
                {
                    name: '🔧 Versión Bot',
                    value: `\`v${config.bot.version}\``,
                    inline: true
                },
                {
                    name: '📊 Comandos',
                    value: `\`${client.commands.size}\``,
                    inline: true
                },
                {
                    name: '🌐 Servidores',
                    value: `\`${client.guilds.cache.size}\``,
                    inline: true
                },
            ],
        });

        await interaction.editReply({ embeds: [pingEmbed] });
    },
};
