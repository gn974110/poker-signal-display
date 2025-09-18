/**
 * Database Migration Manager
 * Manages database migrations for poker signals application
 */

const fs = require('fs').promises;
const path = require('path');
const { executeQuery, executeTransaction } = require('./database');

class MigrationManager {
  constructor() {
    this.migrationsPath = path.join(__dirname, '../migrations');
    this.seedsPath = path.join(__dirname, '../seeds');
  }

  // Create migrations table if it doesn't exist
  async createMigrationsTable() {
    const query = `
      CREATE TABLE IF NOT EXISTS migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        checksum VARCHAR(64),
        INDEX idx_filename (filename)
      ) ENGINE=InnoDB
    `;

    const result = await executeQuery(query);
    if (!result.success) {
      throw new Error(`Failed to create migrations table: ${result.error}`);
    }

    console.log('✅ Migrations table ready');
  }

  // Get list of executed migrations
  async getExecutedMigrations() {
    const query = 'SELECT filename FROM migrations ORDER BY executed_at';
    const result = await executeQuery(query);

    if (!result.success) {
      return [];
    }

    return result.data.map(row => row.filename);
  }

  // Get list of migration files
  async getMigrationFiles() {
    try {
      const files = await fs.readdir(this.migrationsPath);
      return files
        .filter(file => file.endsWith('.sql'))
        .sort();
    } catch (error) {
      console.error('Error reading migrations directory:', error.message);
      return [];
    }
  }

  // Calculate file checksum (simple implementation)
  async calculateChecksum(content) {
    const crypto = require('crypto');
    return crypto.createHash('md5').update(content).digest('hex');
  }

  // Execute a single migration file
  async executeMigration(filename) {
    const filePath = path.join(this.migrationsPath, filename);

    try {
      const content = await fs.readFile(filePath, 'utf8');
      const checksum = await this.calculateChecksum(content);

      // Split content by statements (simple split by ';')
      const statements = content
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

      console.log(`🔄 Executing migration: ${filename}`);

      // Execute each statement
      for (const statement of statements) {
        if (statement.trim()) {
          const result = await executeQuery(statement);
          if (!result.success) {
            throw new Error(`Migration failed at statement: ${statement.substring(0, 100)}... Error: ${result.error}`);
          }
        }
      }

      // Record migration as executed
      const recordQuery = 'INSERT INTO migrations (filename, checksum) VALUES (?, ?)';
      const recordResult = await executeQuery(recordQuery, [filename, checksum]);

      if (!recordResult.success) {
        throw new Error(`Failed to record migration: ${recordResult.error}`);
      }

      console.log(`✅ Migration completed: ${filename}`);
      return true;
    } catch (error) {
      console.error(`❌ Migration failed: ${filename} - ${error.message}`);
      throw error;
    }
  }

  // Run all pending migrations
  async runMigrations() {
    try {
      await this.createMigrationsTable();

      const executedMigrations = await this.getExecutedMigrations();
      const migrationFiles = await this.getMigrationFiles();

      const pendingMigrations = migrationFiles.filter(
        file => !executedMigrations.includes(file)
      );

      if (pendingMigrations.length === 0) {
        console.log('✅ No pending migrations');
        return;
      }

      console.log(`🔄 Running ${pendingMigrations.length} pending migrations...`);

      for (const migration of pendingMigrations) {
        await this.executeMigration(migration);
      }

      console.log('✅ All migrations completed successfully');
    } catch (error) {
      console.error('❌ Migration process failed:', error.message);
      throw error;
    }
  }

  // Get list of seed files
  async getSeedFiles() {
    try {
      const files = await fs.readdir(this.seedsPath);
      return files
        .filter(file => file.endsWith('.sql'))
        .sort();
    } catch (error) {
      console.error('Error reading seeds directory:', error.message);
      return [];
    }
  }

  // Execute seed files
  async runSeeds() {
    try {
      const seedFiles = await this.getSeedFiles();

      if (seedFiles.length === 0) {
        console.log('✅ No seed files found');
        return;
      }

      console.log(`🔄 Running ${seedFiles.length} seed files...`);

      for (const seedFile of seedFiles) {
        const filePath = path.join(this.seedsPath, seedFile);
        const content = await fs.readFile(filePath, 'utf8');

        // Split content by statements
        const statements = content
          .split(';')
          .map(stmt => stmt.trim())
          .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

        console.log(`🔄 Executing seed: ${seedFile}`);

        for (const statement of statements) {
          if (statement.trim()) {
            const result = await executeQuery(statement);
            if (!result.success) {
              console.warn(`⚠️  Seed statement failed (might be expected): ${result.error}`);
            }
          }
        }

        console.log(`✅ Seed completed: ${seedFile}`);
      }

      console.log('✅ All seeds completed');
    } catch (error) {
      console.error('❌ Seed process failed:', error.message);
      throw error;
    }
  }

  // Reset database (drop all tables)
  async resetDatabase() {
    try {
      console.log('🔄 Resetting database...');

      // Get all tables
      const tablesResult = await executeQuery('SHOW TABLES');
      if (!tablesResult.success) {
        throw new Error(`Failed to get tables: ${tablesResult.error}`);
      }

      // Disable foreign key checks
      await executeQuery('SET FOREIGN_KEY_CHECKS = 0');

      // Drop all tables
      for (const tableRow of tablesResult.data) {
        const tableName = Object.values(tableRow)[0];
        const dropResult = await executeQuery(`DROP TABLE IF EXISTS ${tableName}`);
        if (!dropResult.success) {
          console.warn(`⚠️  Failed to drop table ${tableName}: ${dropResult.error}`);
        }
      }

      // Re-enable foreign key checks
      await executeQuery('SET FOREIGN_KEY_CHECKS = 1');

      console.log('✅ Database reset completed');
    } catch (error) {
      console.error('❌ Database reset failed:', error.message);
      throw error;
    }
  }

  // Full setup: reset, migrate, and seed
  async fullSetup() {
    try {
      console.log('🔄 Starting full database setup...');
      await this.resetDatabase();
      await this.runMigrations();
      await this.runSeeds();
      console.log('✅ Full database setup completed');
    } catch (error) {
      console.error('❌ Full database setup failed:', error.message);
      throw error;
    }
  }
}

module.exports = MigrationManager;