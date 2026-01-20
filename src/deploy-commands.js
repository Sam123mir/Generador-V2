// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Deploy Commands Script
// Register slash commands with Discord
// ═══════════════════════════════════════════════════════════════

const { REST, Routes } = require('discord.js');
const fs = require('fs-extra');
const path = require('path');
require('dotenv').config();

const commands = [];
const commandsPath = path.join(__dirname, 'commands');

async function loadCommands(dir) {
    const items = await fs.readdir(dir);

    for (const item of items) {
        const itemPath = path.join(dir, item);
        const stat = await fs.stat(itemPath);

        if (stat.isDirectory()) {
            await loadCommands(itemPath);
        } else if (item.endsWith('.js')) {
            try {
                const command = require(itemPath);
                if ('data' in command && 'execute' in command) {
                    commands.push(command.data.toJSON());
                    console.log(`📦 Loaded: ${command.data.name}`);
                }
            } catch (error) {
                console.error(`❌ Failed to load ${item}: ${error.message}`);
            }
        }
    }
}

async function deploy() {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║              SYNTH-GEN Command Deployment                      ║
╚═══════════════════════════════════════════════════════════════╝
    `);

    // Validate environment variables
    if (!process.env.DISCORD_TOKEN) {
        console.error('❌ DISCORD_TOKEN not found in .env');
        process.exit(1);
    }

    if (!process.env.CLIENT_ID) {
        console.error('❌ CLIENT_ID not found in .env');
        process.exit(1);
    }

    await loadCommands(commandsPath);

    console.log(`\n📊 Total commands: ${commands.length}\n`);

    const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

    try {
        console.log('🔄 Deploying commands...\n');

        // If GUILD_ID is set, deploy to specific guild (faster for testing)
        if (process.env.GUILD_ID) {
            console.log(`📍 Deploying to guild: ${process.env.GUILD_ID}`);

            await rest.put(
                Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
                { body: commands },
            );

            console.log('\n✅ Commands deployed to guild successfully!');
        } else {
            console.log('🌐 Deploying globally...');

            await rest.put(
                Routes.applicationCommands(process.env.CLIENT_ID),
                { body: commands },
            );

            console.log('\n✅ Commands deployed globally! (May take up to 1 hour to propagate)');
        }

        console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                    ✅ Deployment Complete                      ║
╠═══════════════════════════════════════════════════════════════╣
║  Commands: ${String(commands.length).padEnd(46)}║
║  Mode: ${(process.env.GUILD_ID ? 'Guild-specific' : 'Global').padEnd(50)}║
╚═══════════════════════════════════════════════════════════════╝
        `);

    } catch (error) {
        console.error('❌ Deployment failed:', error);
        process.exit(1);
    }
}

deploy();
