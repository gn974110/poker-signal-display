#!/usr/bin/env node

/**
 * Database Setup Script
 * CLI tool for managing database migrations and seeds
 */

const MigrationManager = require('./migration');
const { testConnection, closePool } = require('./database');

async function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  const migrationManager = new MigrationManager();

  try {
    // Test database connection first
    console.log('🔄 Testing database connection...');
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Cannot connect to database. Please check your configuration.');
      process.exit(1);
    }

    switch (command) {
      case 'migrate':
        await migrationManager.runMigrations();
        break;

      case 'seed':
        await migrationManager.runSeeds();
        break;

      case 'reset':
        await migrationManager.resetDatabase();
        break;

      case 'setup':
        await migrationManager.fullSetup();
        break;

      default:
        console.log(`
Database Setup Tool

Usage: node setup.js <command>

Commands:
  migrate    Run pending database migrations
  seed       Run database seeds (sample data)
  reset      Reset database (drop all tables)
  setup      Full setup (reset + migrate + seed)

Examples:
  node setup.js migrate
  node setup.js seed
  node setup.js setup
        `);
        break;
    }

  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  } finally {
    await closePool();
  }
}

// Handle process signals
process.on('SIGINT', async () => {
  console.log('\n🔄 Gracefully shutting down...');
  await closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Gracefully shutting down...');
  await closePool();
  process.exit(0);
});

if (require.main === module) {
  main();
}

module.exports = { main };