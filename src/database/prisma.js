// ═══════════════════════════════════════════════════════════════
// SYNTH-GEN - Prisma Database Client
// Singleton pattern for database connection
// ═══════════════════════════════════════════════════════════════

const { PrismaClient } = require('@prisma/client');

// Create singleton instance
const prisma = new PrismaClient({
    log: process.env.NODE_ENV === 'development'
        ? ['query', 'info', 'warn', 'error']
        : ['error'],
});

// Handle connection errors
prisma.$connect()
    .then(() => {
        console.log('📦 [Database] Connected successfully');
    })
    .catch((error) => {
        console.error('❌ [Database] Connection failed:', error);
        process.exit(1);
    });

// Graceful shutdown
process.on('beforeExit', async () => {
    await prisma.$disconnect();
});

module.exports = prisma;
