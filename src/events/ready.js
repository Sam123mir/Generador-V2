// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Ready Event
// Triggered when the bot is ready and connected
// ═══════════════════════════════════════════════════════════════

const { ActivityType } = require('discord.js');
const config = require('../config/config');
const logger = require('../utils/logger');
const prisma = require('../database/prisma');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        logger.info(`Logged in as ${client.user.tag}!`, 'bot');
        logger.info(`Serving ${client.guilds.cache.size} server(s)`, 'bot');

        // Set bot status
        client.user.setPresence({
            activities: [
                {
                    name: '/register | SYNTH-GEN',
                    type: ActivityType.Playing,
                }
            ],
            status: 'online',
        });

        // Initialize first owner from environment if database is empty
        try {
            const ownerCount = await prisma.owner.count();

            if (ownerCount === 0 && config.bot.guildId) {
                const guild = await client.guilds.fetch(config.bot.guildId);
                const owner = await guild.fetchOwner();

                if (owner) {
                    await prisma.owner.create({
                        data: {
                            id: owner.id,
                            addedBy: 'SYSTEM',
                        }
                    });

                    // Also register the owner as a user
                    await prisma.user.upsert({
                        where: { id: owner.id },
                        update: {},
                        create: {
                            id: owner.id,
                            username: owner.user.username,
                            plan: 'PREMIUM',
                        }
                    });

                    logger.info(`Server owner ${owner.user.tag} registered as bot owner`, 'bot');
                }
            }
        } catch (error) {
            logger.error(`Failed to initialize owner: ${error.message}`, 'bot');
        }

        // Log bot statistics
        const stats = {
            users: await prisma.user.count(),
            services: await prisma.service.count(),
            accounts: await prisma.account.count({ where: { used: false } }),
            keys: await prisma.key.count({ where: { used: false } }),
        };

        logger.info(`Database stats: ${stats.users} users, ${stats.services} services, ${stats.accounts} available accounts, ${stats.keys} unused keys`, 'bot');

        console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                    ✅ SYNTH-GEN ONLINE                        ║
╠═══════════════════════════════════════════════════════════════╣
║  Bot Tag: ${client.user.tag.padEnd(47)}║
║  Servers: ${String(client.guilds.cache.size).padEnd(47)}║
║  Commands: ${String(client.commands.size).padEnd(46)}║
║  Users: ${String(stats.users).padEnd(49)}║
║  Services: ${String(stats.services).padEnd(46)}║
║  Accounts: ${String(stats.accounts).padEnd(46)}║
╚═══════════════════════════════════════════════════════════════╝
        `);
    },
};
