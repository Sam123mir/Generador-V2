// ═══════════════════════════════════════════════════════════════════════════
// SYNTH-GEN - Restock Command (Enterprise Edition)
// Add accounts to multiple generators at once - Faster Selection
// ═══════════════════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { restockAccounts, createService, getServiceByName } = require('../../services/stockService');
const { isOwner, isStaff } = require('../../utils/permissions');
const { parseAccountFile } = require('../../utils/fileParser');
const embeds = require('../../utils/embedBuilder');
const config = require('../../config/config');
const logger = require('../../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('restock')
        .setDescription('📦 Añadir cuentas al sistema desde archivo')
        .addAttachmentOption(option =>
            option
                .setName('archivo')
                .setDescription('Archivo .txt o .csv con cuentas (email:pass)')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('servicio')
                .setDescription('Nombre del servicio (ej: Netflix, Spotify)')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('tipo')
                .setDescription('Selecciona los generadores de destino')
                .setRequired(true)
                .addChoices(
                    { name: '🆓 Solo Free', value: 'FREE' },
                    { name: '👑 Solo Premium', value: 'PREMIUM' },
                    { name: '💎 Solo Booster', value: 'BOOSTER' },
                    { name: '🆓 + 👑 (Free y Premium)', value: 'FREE_PREMIUM' },
                    { name: '🆓 + 💎 (Free y Booster)', value: 'FREE_BOOSTER' },
                    { name: '👑 + 💎 (Premium y Booster)', value: 'PREMIUM_BOOSTER' },
                    { name: '🚀 TODOS (Los 3)', value: 'ALL' }
                )
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async execute(interaction) {
        // Check staff/owner permissions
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

        await interaction.deferReply({ ephemeral: true });

        const attachment = interaction.options.getAttachment('archivo');
        const serviceName = interaction.options.getString('servicio');
        const tipoSeleccion = interaction.options.getString('tipo');

        // Determine target plans based on selection
        const selectedPlans = [];
        if (tipoSeleccion === 'FREE') selectedPlans.push('FREE');
        else if (tipoSeleccion === 'PREMIUM') selectedPlans.push('PREMIUM');
        else if (tipoSeleccion === 'BOOSTER') selectedPlans.push('BOOSTER');
        else if (tipoSeleccion === 'FREE_PREMIUM') selectedPlans.push('FREE', 'PREMIUM');
        else if (tipoSeleccion === 'FREE_BOOSTER') selectedPlans.push('FREE', 'BOOSTER');
        else if (tipoSeleccion === 'PREMIUM_BOOSTER') selectedPlans.push('PREMIUM', 'BOOSTER');
        else if (tipoSeleccion === 'ALL') selectedPlans.push('FREE', 'PREMIUM', 'BOOSTER');

        // Validate file
        if (!attachment.name.endsWith('.txt') && !attachment.name.endsWith('.csv')) {
            return await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Formato Inválido',
                    '❌ Solo se aceptan archivos `.txt` o `.csv`'
                )],
            });
        }

        // Build generators string for display
        const planEmojis = { FREE: '🆓', PREMIUM: '👑', BOOSTER: '💎' };
        const generatorsStr = selectedPlans.map(p => `${planEmojis[p]} ${p}`).join(', ');

        // Processing embed
        await interaction.editReply({
            embeds: [embeds.infoEmbed(
                '⏳ Procesando Archivo',
                `\`\`\`ansi\n` +
                `\u001b[1;36m📁 Archivo:\u001b[0m ${attachment.name}\n` +
                `\u001b[1;36m📦 Servicio:\u001b[0m ${serviceName}\n` +
                `\u001b[1;36m🎮 Destino:\u001b[0m ${generatorsStr}\n` +
                `\`\`\`\n` +
                `Por favor espera mientras validamos y añadimos las cuentas...`
            )],
        });

        try {
            // Fetch and parse file
            const response = await fetch(attachment.url);
            const fileContent = await response.text();

            // parseAccountFile already handles internal duplicate filtering in fileParser.js
            const parseResult = await parseAccountFile(fileContent, attachment.name);

            if (parseResult.accounts.length === 0) {
                return await interaction.editReply({
                    embeds: [embeds.errorEmbed(
                        'Archivo Vacío',
                        '❌ No se encontraron cuentas válidas en el archivo.\n\n' +
                        '**Formato esperado:**\n' +
                        '```\nemail@example.com:password\nuser:pass123\n```'
                    )],
                });
            }

            // Add accounts to each selected generator
            const results = [];

            for (const planType of selectedPlans) {
                // Create unique service name per plan type
                const fullServiceName = `${serviceName.toLowerCase().replace(/\s+/g, '_')}_${planType.toLowerCase()}`;

                // Get or create service
                let service = await getServiceByName(fullServiceName);
                if (!service) {
                    service = await createService(fullServiceName, serviceName, planType);
                }

                // Add accounts (restockAccounts handles strict DB duplicate filtering)
                const result = await restockAccounts(
                    service.id,
                    parseResult.accounts,
                    interaction.user.id
                );

                results.push({
                    plan: planType,
                    emoji: planEmojis[planType],
                    added: result.added,
                    duplicates: result.duplicates
                });

                logger.info(`Restock: ${result.added} accounts added to ${serviceName} (${planType}) by ${interaction.user.tag}`, 'restock');
            }

            // Build results summary
            const resultsSummary = results.map(r =>
                `${r.emoji} **${r.plan}:** +${r.added} cuentas${r.duplicates > 0 ? ` _(${r.duplicates} duplicadas omitidas)_` : ''}`
            ).join('\n');

            // Success summary for admin (ephemeral)
            const successEmbed = embeds.createEmbed({
                color: 0x00FF88,
                title: '📦 ¡RESTOCK COMPLETADO!',
                description:
                    `\`\`\`ansi\n` +
                    `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
                    `\u001b[1;32m║\u001b[0m   \u001b[1;33m🚀 CUENTAS ACTUALIZADAS 🚀\u001b[0m   \u001b[1;32m║\u001b[0m\n` +
                    `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
                    `\`\`\``,
                fields: [
                    { name: '🎮 Servicio', value: `\`\`\`${serviceName}\`\`\``, inline: true },
                    { name: '📊 Total Únicas', value: `\`\`\`${parseResult.accounts.length}\`\`\``, inline: true },
                    { name: '🎯 Generadores', value: resultsSummary, inline: false },
                ],
                footer: { text: `${config.bot.name} • Sistema de Stock` },
            });

            await interaction.editReply({ embeds: [successEmbed] });

            // Send notification to restock channel (public)
            if (config.channels.restock) {
                try {
                    const restockChannel = await interaction.client.channels.fetch(config.channels.restock);
                    if (restockChannel) {
                        const publicEmbed = embeds.createEmbed({
                            color: 0x00FF88,
                            author: {
                                name: interaction.guild.name,
                                iconURL: interaction.guild.iconURL({ dynamic: true }),
                            },
                            title: '📦 ¡NUEVO RESTOCK!',
                            description:
                                `\`\`\`ansi\n` +
                                `\u001b[1;32m╔══════════════════════════════════════╗\u001b[0m\n` +
                                `\u001b[1;32m║\u001b[0m    \u001b[1;33m🔥 ¡CUENTAS DISPONIBLES! 🔥\u001b[0m    \u001b[1;32m║\u001b[0m\n` +
                                `\u001b[1;32m╚══════════════════════════════════════╝\u001b[0m\n` +
                                `\`\`\`\n` +
                                `> Se han añadido nuevas cuentas de **${serviceName}**\n\n` +
                                results.map(r => `${r.emoji} **${r.plan} Actualizado**`).join('\n') +
                                `\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
                            footer: { text: `Usa /stock para ver disponibilidad • ${config.bot.name}` },
                        });

                        const pingContent = config.roles.restockPing ? `<@&${config.roles.restockPing}>` : '';
                        await restockChannel.send({ content: pingContent, embeds: [publicEmbed] });
                    }
                } catch (err) {
                    logger.warn(`Could not send restock notification: ${err.message}`, 'restock');
                }
            }

        } catch (error) {
            logger.error(`Restock failed: ${error.message}`, 'restock');
            await interaction.editReply({
                embeds: [embeds.errorEmbed('Error', `❌ Error al procesar el archivo: ${error.message}`)],
            });
        }
    },
};
