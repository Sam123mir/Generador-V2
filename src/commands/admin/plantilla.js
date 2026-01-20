// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Plantilla Command (ENHANCED UI)
// Create complete server structure from template
// ═══════════════════════════════════════════════════════════════

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, PermissionsBitField } = require('discord.js');
const { isOwner } = require('../../utils/permissions');
const embeds = require('../../utils/embedBuilder');
const logger = require('../../utils/logger');

// ═══════════════════════════════════════════════════════════════
// ENHANCED SERVER TEMPLATE - Modern & Professional Design
// ═══════════════════════════════════════════════════════════════

const TEMPLATE = {
    roles: [
        { name: '⚡ Owner', color: '#FF3838', permissions: ['Administrator'], position: 8 },
        { name: '🔧 Developer', color: '#A855F7', permissions: ['Administrator'], position: 7 },
        { name: '🛡️ Admin', color: '#3B82F6', permissions: ['ManageGuild', 'ManageChannels', 'ManageRoles', 'BanMembers', 'KickMembers', 'ModerateMembers'], position: 6 },
        { name: '👑 Premium', color: '#FBBF24', permissions: [], position: 5 },
        { name: '💎 Booster', color: '#F472B6', permissions: [], position: 4 },
        { name: '🎮 Usuario', color: '#6B7280', permissions: [], position: 3 },
        { name: '✅ Verificado', color: '#10B981', permissions: [], position: 2 },
        { name: '⏳ Sin Verificar', color: '#4B5563', permissions: [], position: 1 },
        { name: '📢 Restock Ping', color: '#F97316', permissions: [], mentionable: true, position: 0 },
    ],
    categories: [
        // ═══ INFORMACIÓN PÚBLICA ═══
        {
            name: '🌟・BIENVENIDA',
            channels: [
                { name: '📜・reglas', type: 'text', readOnly: true },
                { name: '📢・anuncios', type: 'text', readOnly: true },
                { name: '🔔・actualizaciones', type: 'text', readOnly: true },
                { name: '✨・verificación', type: 'text', publicWrite: true },
            ],
            publicView: true,
        },
        // ═══ ZONA SOCIAL ═══
        {
            name: '💬・COMUNIDAD',
            channels: [
                { name: '🗣️・chat-general', type: 'text' },
                { name: '🎭・off-topic', type: 'text' },
                { name: '🖼️・media', type: 'text' },
                { name: '🤖・comandos-bot', type: 'text' },
            ],
            requireVerified: true,
        },
        // ═══ GENERADORES ═══
        {
            name: '⚡・GENERADORES',
            channels: [
                { name: '🆓・gen-free', type: 'text', requireFree: true },
                { name: '👑・gen-premium', type: 'text', requirePremium: true },
                { name: '💎・gen-booster', type: 'text', requireBooster: true },
                { name: '📊・stock-actual', type: 'text', readOnly: true },
            ],
            requireVerified: true,
        },
        // ═══ ZONA PREMIUM ═══
        {
            name: '👑・ZONA VIP',
            channels: [
                { name: '💫・chat-premium', type: 'text' },
                { name: '🎁・beneficios', type: 'text', readOnly: true },
                { name: '🎯・soporte-vip', type: 'text' },
            ],
            requirePremium: true,
        },
        // ═══ ZONA BOOSTER ═══
        {
            name: '💎・NITRO BOOSTERS',
            channels: [
                { name: '🌈・lounge-booster', type: 'text' },
                { name: '⭐・exclusivo-booster', type: 'text' },
                { name: '🎀・agradecimientos', type: 'text', readOnly: true },
            ],
            requireBooster: true,
        },
        // ═══ SOPORTE ═══
        {
            name: '🎫・SOPORTE',
            channels: [
                { name: '❓・ayuda', type: 'text' },
                { name: '🐛・reportar-bugs', type: 'text' },
                { name: '🔑・canjear-keys', type: 'text' },
                { name: '💡・sugerencias', type: 'text' },
            ],
            requireVerified: true,
        },
        // ═══ ADMINISTRACIÓN ═══
        {
            name: '🔒・STAFF',
            channels: [
                { name: '📋・panel-control', type: 'text' },
                { name: '📝・logs-sistema', type: 'text' },
                { name: '📦・logs-restock', type: 'text' },
                { name: '🔨・moderación', type: 'text' },
                { name: '⚙️・configuración', type: 'text' },
            ],
            requireAdmin: true,
        },
        // ═══ CANALES DE VOZ ═══
        {
            name: '🔊・VOZ',
            channels: [
                { name: '🎙️ General', type: 'voice' },
                { name: '🎮 Gaming', type: 'voice' },
                { name: '🎵 Música', type: 'voice' },
                { name: '🎧 Soporte Voz', type: 'voice' },
            ],
            requireVerified: true,
        },
    ],
};

module.exports = {
    data: new SlashCommandBuilder()
        .setName('plantilla')
        .setDescription('🏗️ Crear la estructura completa del servidor (¡DESTRUCTIVO!)')
        .addBooleanOption(option =>
            option
                .setName('confirmar')
                .setDescription('Confirma que deseas ELIMINAR todos los canales y roles existentes')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        // Only owners can use this
        const callerIsOwner = await isOwner(interaction.user.id);

        if (!callerIsOwner) {
            return await interaction.reply({
                embeds: [embeds.errorEmbed(
                    'Sin Permisos',
                    'Solo los owners del bot pueden usar este comando destructivo.'
                )],
                ephemeral: true,
            });
        }

        const confirm = interaction.options.getBoolean('confirmar');

        if (!confirm) {
            return await interaction.reply({
                embeds: [embeds.warningEmbed(
                    'Confirmación Requerida',
                    'Debes confirmar estableciendo la opción `confirmar` en `True`.\n\n' +
                    '⚠️ **ADVERTENCIA:** Este comando eliminará TODOS los canales y roles existentes.'
                )],
                ephemeral: true,
            });
        }

        await interaction.reply({
            embeds: [embeds.infoEmbed(
                '🏗️ Construyendo Servidor...',
                '```\n' +
                '╔══════════════════════════════════════╗\n' +
                '║     SYNTH-GEN Template Builder       ║\n' +
                '╠══════════════════════════════════════╣\n' +
                '║  ⏳ Iniciando construcción...        ║\n' +
                '╚══════════════════════════════════════╝\n' +
                '```'
            )],
        });

        const guild = interaction.guild;
        const currentChannel = interaction.channel;
        const createdRoles = {};
        let progress = 0;

        try {
            // Step 1: Delete all channels except current
            await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    '🏗️ Paso 1/4',
                    '```\n' +
                    '╔══════════════════════════════════════╗\n' +
                    '║  🗑️ Eliminando canales existentes... ║\n' +
                    '║  ████░░░░░░░░░░░░░░░░░░░░░░░ 25%    ║\n' +
                    '╚══════════════════════════════════════╝\n' +
                    '```'
                )],
            });

            for (const channel of guild.channels.cache.values()) {
                if (channel.id !== currentChannel.id) {
                    try {
                        await channel.delete();
                    } catch (err) { }
                }
            }

            // Step 2: Delete all manageable roles
            await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    '🏗️ Paso 2/4',
                    '```\n' +
                    '╔══════════════════════════════════════╗\n' +
                    '║  🗑️ Eliminando roles existentes...   ║\n' +
                    '║  ████████░░░░░░░░░░░░░░░░░░ 50%     ║\n' +
                    '╚══════════════════════════════════════╝\n' +
                    '```'
                )],
            });

            for (const role of guild.roles.cache.values()) {
                if (role.id !== guild.id && role.editable && !role.managed) {
                    try {
                        await role.delete();
                    } catch (err) { }
                }
            }

            // Step 3: Create roles
            await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    '🏗️ Paso 3/4',
                    '```\n' +
                    '╔══════════════════════════════════════╗\n' +
                    '║  ✨ Creando roles nuevos...          ║\n' +
                    '║  ████████████░░░░░░░░░░░░░ 75%      ║\n' +
                    '╚══════════════════════════════════════╝\n' +
                    '```'
                )],
            });

            for (const roleData of TEMPLATE.roles.reverse()) {
                try {
                    const permissions = roleData.permissions.map(p => PermissionsBitField.Flags[p] || 0n);
                    const role = await guild.roles.create({
                        name: roleData.name,
                        color: roleData.color,
                        permissions: permissions,
                        mentionable: roleData.mentionable || false,
                        reason: 'SYNTH-GEN Template',
                    });
                    createdRoles[roleData.name] = role;
                } catch (err) {
                    logger.error(`Failed to create role ${roleData.name}: ${err.message}`, 'plantilla');
                }
            }

            // Step 4: Create categories and channels
            await interaction.editReply({
                embeds: [embeds.infoEmbed(
                    '🏗️ Paso 4/4',
                    '```\n' +
                    '╔══════════════════════════════════════╗\n' +
                    '║  📁 Creando estructura de canales... ║\n' +
                    '║  ████████████████████░░░░░ 90%      ║\n' +
                    '╚══════════════════════════════════════╝\n' +
                    '```'
                )],
            });

            for (const categoryData of TEMPLATE.categories) {
                // Create category
                const permissionOverwrites = [
                    { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                ];

                // Set category permissions
                if (categoryData.publicView) {
                    permissionOverwrites[0] = { id: guild.id, allow: [PermissionsBitField.Flags.ViewChannel] };
                }

                if (categoryData.requireVerified && createdRoles['✅ Verificado']) {
                    permissionOverwrites.push({
                        id: createdRoles['✅ Verificado'].id,
                        allow: [PermissionsBitField.Flags.ViewChannel],
                    });
                }

                if (categoryData.requirePremium && createdRoles['👑 Premium']) {
                    permissionOverwrites.push({
                        id: createdRoles['👑 Premium'].id,
                        allow: [PermissionsBitField.Flags.ViewChannel],
                    });
                }

                if (categoryData.requireBooster && createdRoles['💎 Booster']) {
                    permissionOverwrites.push({
                        id: createdRoles['💎 Booster'].id,
                        allow: [PermissionsBitField.Flags.ViewChannel],
                    });
                }

                if (categoryData.requireAdmin) {
                    if (createdRoles['🛡️ Admin']) {
                        permissionOverwrites.push({
                            id: createdRoles['🛡️ Admin'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                    if (createdRoles['🔧 Developer']) {
                        permissionOverwrites.push({
                            id: createdRoles['🔧 Developer'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                    if (createdRoles['⚡ Owner']) {
                        permissionOverwrites.push({
                            id: createdRoles['⚡ Owner'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                }

                // Also grant access to premium roles for verified categories
                if (categoryData.requireVerified) {
                    if (createdRoles['🎮 Usuario']) {
                        permissionOverwrites.push({
                            id: createdRoles['🎮 Usuario'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                    if (createdRoles['👑 Premium']) {
                        permissionOverwrites.push({
                            id: createdRoles['👑 Premium'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                    if (createdRoles['💎 Booster']) {
                        permissionOverwrites.push({
                            id: createdRoles['💎 Booster'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel],
                        });
                    }
                }

                const category = await guild.channels.create({
                    name: categoryData.name,
                    type: ChannelType.GuildCategory,
                    permissionOverwrites,
                });

                // Create channels in category
                for (const channelData of categoryData.channels) {
                    const channelPerms = [...permissionOverwrites];

                    if (channelData.readOnly) {
                        channelPerms.push({
                            id: guild.id,
                            deny: [PermissionsBitField.Flags.SendMessages],
                        });
                    }

                    if (channelData.requireFree && createdRoles['🎮 Usuario']) {
                        channelPerms.push({
                            id: createdRoles['🎮 Usuario'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
                        });
                    }

                    if (channelData.requirePremium && createdRoles['👑 Premium']) {
                        channelPerms.push({
                            id: createdRoles['👑 Premium'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
                        });
                    }

                    if (channelData.requireBooster && createdRoles['💎 Booster']) {
                        channelPerms.push({
                            id: createdRoles['💎 Booster'].id,
                            allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
                        });
                    }

                    await guild.channels.create({
                        name: channelData.name,
                        type: channelData.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
                        parent: category.id,
                        permissionOverwrites: channelPerms,
                    });
                }
            }

            // Move current channel to a category or keep it
            try {
                await currentChannel.setParent(null);
                await currentChannel.setName('⚙️・setup-completado');
            } catch (err) { }

            logger.info(`Template created by ${interaction.user.tag}`, 'plantilla');

            // Generate env config with simpler role names
            const roleMapping = {
                '⚡ Owner': 'ROLE_OWNER',
                '🔧 Developer': 'ROLE_DEV',
                '🛡️ Admin': 'ROLE_ADMIN',
                '👑 Premium': 'ROLE_PREMIUM',
                '💎 Booster': 'ROLE_BOOSTER',
                '🎮 Usuario': 'ROLE_FREE',
                '✅ Verificado': 'ROLE_VERIFIED',
                '⏳ Sin Verificar': 'ROLE_UNVERIFIED',
                '📢 Restock Ping': 'ROLE_RESTOCK_PING',
            };

            const envConfig = Object.entries(createdRoles)
                .map(([name, role]) => {
                    const envKey = roleMapping[name] || `ROLE_${name}`;
                    return `${envKey}=${role.id}`;
                })
                .join('\n');

            const totalChannels = TEMPLATE.categories.reduce((acc, c) => acc + c.channels.length, 0);

            await interaction.editReply({
                embeds: [embeds.createEmbed({
                    color: 0x10B981,
                    title: '✅ ¡Servidor Configurado!',
                    description:
                        '```\n' +
                        '╔══════════════════════════════════════╗\n' +
                        '║     🎉 CONSTRUCCIÓN COMPLETA 🎉      ║\n' +
                        '║  ████████████████████████████ 100%  ║\n' +
                        '╚══════════════════════════════════════╝\n' +
                        '```\n\n' +
                        `**📊 Resumen de Creación:**\n` +
                        `> 🎭 **${TEMPLATE.roles.length}** roles creados\n` +
                        `> 📁 **${TEMPLATE.categories.length}** categorías creadas\n` +
                        `> 💬 **${totalChannels}** canales creados\n\n` +
                        `**🔧 IDs para tu archivo .env:**\n\`\`\`env\n${envConfig}\n\`\`\`\n\n` +
                        `✨ **Siguiente paso:** Copia estos IDs a tu archivo \`.env\` y reinicia el bot.`,
                })],
            });

        } catch (error) {
            logger.error(`Template creation failed: ${error.message}`, 'plantilla');
            await interaction.editReply({
                embeds: [embeds.errorEmbed(
                    'Error',
                    `Error al crear la plantilla: ${error.message}`
                )],
            });
        }
    },
};
