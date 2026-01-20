// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Main Entry Point
// Discord Account Generator Bot v1.0.0
// ═══════════════════════════════════════════════════════════════

const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const fs = require('fs-extra');
const path = require('path');
const cron = require('node-cron');
const config = require('./config/config');
const logger = require('./utils/logger');
const { cleanupExpiredCooldowns } = require('./utils/cooldown');

// ═══════════════════════════════════════════════════════════════
// Create Discord Client
// ═══════════════════════════════════════════════════════════════

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.GuildPresences,
    ],
    partials: [
        Partials.Channel,
        Partials.Message,
        Partials.User,
        Partials.GuildMember,
    ],
});

// Store commands in collection
client.commands = new Collection();
client.cooldowns = new Collection();

// ═══════════════════════════════════════════════════════════════
// Load Commands
// ═══════════════════════════════════════════════════════════════

async function loadCommands() {
    const commandsPath = path.join(__dirname, 'commands');

    if (!await fs.pathExists(commandsPath)) {
        logger.warn('Commands directory not found, creating...', 'bot');
        await fs.ensureDir(commandsPath);
        return;
    }

    const commandFolders = await fs.readdir(commandsPath);

    for (const folder of commandFolders) {
        const folderPath = path.join(commandsPath, folder);
        const stat = await fs.stat(folderPath);

        if (!stat.isDirectory()) continue;

        const commandFiles = (await fs.readdir(folderPath)).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            const filePath = path.join(folderPath, file);
            try {
                const command = require(filePath);

                if ('data' in command && 'execute' in command) {
                    client.commands.set(command.data.name, command);
                    logger.info(`Loaded command: /${command.data.name}`, 'bot');
                } else {
                    logger.warn(`Command at ${filePath} missing required properties`, 'bot');
                }
            } catch (error) {
                logger.error(`Failed to load command ${file}: ${error.message}`, 'bot');
            }
        }
    }

    logger.info(`Loaded ${client.commands.size} commands`, 'bot');
}

// ═══════════════════════════════════════════════════════════════
// Load Events
// ═══════════════════════════════════════════════════════════════

async function loadEvents() {
    const eventsPath = path.join(__dirname, 'events');

    if (!await fs.pathExists(eventsPath)) {
        logger.warn('Events directory not found, creating...', 'bot');
        await fs.ensureDir(eventsPath);
        return;
    }

    const eventFiles = (await fs.readdir(eventsPath)).filter(file => file.endsWith('.js'));

    for (const file of eventFiles) {
        const filePath = path.join(eventsPath, file);
        try {
            const event = require(filePath);

            if (event.once) {
                client.once(event.name, (...args) => event.execute(...args, client));
            } else {
                client.on(event.name, (...args) => event.execute(...args, client));
            }

            logger.info(`Loaded event: ${event.name}`, 'bot');
        } catch (error) {
            logger.error(`Failed to load event ${file}: ${error.message}`, 'bot');
        }
    }
}

// ═══════════════════════════════════════════════════════════════
// Setup Scheduled Tasks
// ═══════════════════════════════════════════════════════════════

function setupScheduledTasks() {
    // Cleanup expired cooldowns every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
        try {
            await cleanupExpiredCooldowns();
            logger.debug('Cleaned up expired cooldowns', 'scheduler');
        } catch (error) {
            logger.error(`Cooldown cleanup failed: ${error.message}`, 'scheduler');
        }
    });

    // Check premium expirations every minute
    cron.schedule('* * * * *', async () => {
        try {
            const prisma = require('./database/prisma');

            // Find expired premium users
            const expiredUsers = await prisma.user.findMany({
                where: {
                    plan: 'PREMIUM',
                    premiumExpiry: {
                        lt: new Date()
                    }
                }
            });

            for (const user of expiredUsers) {
                // Downgrade to FREE
                await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        plan: 'FREE',
                        premiumExpiry: null
                    }
                });

                // Try to remove premium role
                try {
                    const guild = await client.guilds.fetch(config.bot.guildId);
                    const member = await guild.members.fetch(user.id);
                    if (config.roles.premium) {
                        await member.roles.remove(config.roles.premium);
                    }
                    if (config.roles.free) {
                        await member.roles.add(config.roles.free);
                    }

                    logger.info(`Premium expired for user ${user.id}`, 'premium');
                } catch (err) {
                    // User might have left the server
                    logger.debug(`Could not update roles for ${user.id}: ${err.message}`, 'premium');
                }
            }
        } catch (error) {
            logger.error(`Premium expiration check failed: ${error.message}`, 'scheduler');
        }
    });

    // Check giveaway endings every 30 seconds
    cron.schedule('*/30 * * * * *', async () => {
        try {
            const prisma = require('./database/prisma');
            const { endGiveaway } = require('./services/giveawayService');

            const endedGiveaways = await prisma.giveaway.findMany({
                where: {
                    ended: false,
                    endsAt: { lt: new Date() }
                }
            });

            for (const giveaway of endedGiveaways) {
                await endGiveaway(client, giveaway.id);
            }
        } catch (error) {
            // Giveaway service might not exist yet
            if (!error.message.includes('Cannot find module')) {
                logger.error(`Giveaway check failed: ${error.message}`, 'scheduler');
            }
        }
    });

    logger.info('Scheduled tasks initialized', 'scheduler');
}

// ═══════════════════════════════════════════════════════════════
// Error Handling
// ═══════════════════════════════════════════════════════════════

process.on('unhandledRejection', (reason, promise) => {
    logger.error(`Unhandled Rejection: ${reason}`, 'error');
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
    logger.error(`Uncaught Exception: ${error.message}`, 'error');
    console.error('Uncaught Exception:', error);
    // Don't exit - try to keep the bot running
});

// ═══════════════════════════════════════════════════════════════
// Start Bot
// ═══════════════════════════════════════════════════════════════

async function start() {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ███████╗██╗   ██╗███╗   ██╗████████╗██╗  ██╗                ║
║   ██╔════╝╚██╗ ██╔╝████╗  ██║╚══██╔══╝██║  ██║                ║
║   ███████╗ ╚████╔╝ ██╔██╗ ██║   ██║   ███████║                ║
║   ╚════██║  ╚██╔╝  ██║╚██╗██║   ██║   ██╔══██║                ║
║   ███████║   ██║   ██║ ╚████║   ██║   ██║  ██║                ║
║   ╚══════╝   ╚═╝   ╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝                ║
║                                                               ║
║   ██████╗ ███████╗███╗   ██╗                                  ║
║  ██╔════╝ ██╔════╝████╗  ██║                                  ║
║  ██║  ███╗█████╗  ██╔██╗ ██║                                  ║
║  ██║   ██║██╔══╝  ██║╚██╗██║                                  ║
║  ╚██████╔╝███████╗██║ ╚████║                                  ║
║   ╚═════╝ ╚══════╝╚═╝  ╚═══╝                                  ║
║                                                               ║
║   Account Generator Bot v${config.bot.version}                            ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
    `);

    logger.info('Starting SYNTH-GEN...', 'bot');

    // Load commands and events
    await loadCommands();
    await loadEvents();

    // Setup scheduled tasks
    setupScheduledTasks();

    // Login to Discord
    try {
        await client.login(config.bot.token);
    } catch (error) {
        logger.error(`Failed to login: ${error.message}`, 'bot');
        console.error('Login Error:', error);
        process.exit(1);
    }
}

// Run the bot
start();

// Export client for use in other modules
module.exports = client;
