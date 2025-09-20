/**
 * Base Data Access Object (DAO) for Scanner Database Tables
 * Provides common database operations and query building
 */

const dbConnection = require('../utils/dbConnection');
const logger = require('../utils/logger');
const { BaseValidator, SqlInjectionDetector } = require('../utils/validator');
const { tableConfig, queryConfig } = require('../config/database');

class BaseDao {
  constructor(tableName) {
    this.tableName = tableName;
    this.db = dbConnection;
  }

  /**
   * Build SELECT query with optional conditions
   */
  buildSelectQuery(fields = ['*'], conditions = {}, options = {}) {
    let query = `SELECT ${Array.isArray(fields) ? fields.join(', ') : fields} FROM ${this.tableName}`;
    const params = [];

    // Add WHERE conditions
    if (Object.keys(conditions).length > 0) {
      const whereClause = this.buildWhereClause(conditions, params);
      query += ` WHERE ${whereClause}`;
    }

    // Add ORDER BY
    if (options.orderBy) {
      query += ` ORDER BY ${options.orderBy}`;
      if (options.orderDirection) {
        query += ` ${options.orderDirection}`;
      }
    }

    // Add LIMIT and OFFSET for pagination
    if (options.limit) {
      query += ` LIMIT ?`;
      params.push(parseInt(options.limit));

      if (options.offset) {
        query += ` OFFSET ?`;
        params.push(parseInt(options.offset));
      }
    }

    return { query, params };
  }

  /**
   * Build WHERE clause from conditions object
   */
  buildWhereClause(conditions, params) {
    const clauses = [];

    for (const [field, value] of Object.entries(conditions)) {
      // Validate field name to prevent SQL injection
      const sanitizedField = this.sanitizeFieldName(field);

      if (value === null || value === undefined) {
        clauses.push(`${sanitizedField} IS NULL`);
      } else if (Array.isArray(value)) {
        const placeholders = value.map(() => '?').join(', ');
        clauses.push(`${sanitizedField} IN (${placeholders})`);
        params.push(...value);
      } else if (typeof value === 'object' && value.operator) {
        // Support for custom operators like LIKE, >, <, etc.
        clauses.push(`${sanitizedField} ${value.operator} ?`);
        params.push(value.value);
      } else {
        clauses.push(`${sanitizedField} = ?`);
        params.push(value);
      }
    }

    return clauses.join(' AND ');
  }

  /**
   * Sanitize field name to prevent SQL injection
   */
  sanitizeFieldName(fieldName) {
    // Only allow alphanumeric characters and underscores
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(fieldName)) {
      throw new Error(`Invalid field name: ${fieldName}`);
    }
    return fieldName;
  }

  /**
   * Generic find method
   */
  async find(conditions = {}, options = {}) {
    const timer = logger.timer(`${this.tableName}_find`);

    try {
      const { query, params } = this.buildSelectQuery(['*'], conditions, options);

      logger.db.query(query, params, 0, {
        table: this.tableName,
        operation: 'find'
      });

      const validatedParams = BaseValidator.validateSqlParams(params);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        rowCount: result.rows.length
      });

      return result.rows;
    } catch (error) {
      logger.db.queryError(`SELECT from ${this.tableName}`, [], error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Find single record by conditions
   */
  async findOne(conditions = {}, options = {}) {
    const records = await this.find(conditions, { ...options, limit: 1 });
    return records.length > 0 ? records[0] : null;
  }

  /**
   * Find by primary key
   */
  async findById(id, primaryKey = 'id') {
    return this.findOne({ [primaryKey]: id });
  }

  /**
   * Count records matching conditions
   */
  async count(conditions = {}) {
    const timer = logger.timer(`${this.tableName}_count`);

    try {
      const { query, params } = this.buildSelectQuery(['COUNT(*) as count'], conditions);

      logger.db.query(query, params, 0, {
        table: this.tableName,
        operation: 'count'
      });

      const validatedParams = BaseValidator.validateSqlParams(params);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        count: result.rows[0].count
      });

      return parseInt(result.rows[0].count);
    } catch (error) {
      logger.db.queryError(`COUNT from ${this.tableName}`, [], error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Insert new record
   */
  async insert(data) {
    const timer = logger.timer(`${this.tableName}_insert`);

    try {
      const fields = Object.keys(data);
      const values = Object.values(data);
      const placeholders = values.map(() => '?').join(', ');

      const query = `INSERT INTO ${this.tableName} (${fields.join(', ')}) VALUES (${placeholders})`;

      logger.db.query(query, values, 0, {
        table: this.tableName,
        operation: 'insert'
      });

      const validatedParams = BaseValidator.validateSqlParams(values);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        insertId: result.rows.insertId
      });

      return result.rows.insertId;
    } catch (error) {
      logger.db.queryError(`INSERT into ${this.tableName}`, Object.values(data), error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Update records matching conditions
   */
  async update(data, conditions) {
    const timer = logger.timer(`${this.tableName}_update`);

    try {
      const setClause = Object.keys(data).map(field => `${this.sanitizeFieldName(field)} = ?`).join(', ');
      const setValues = Object.values(data);

      const params = [...setValues];
      const whereClause = this.buildWhereClause(conditions, params);

      const query = `UPDATE ${this.tableName} SET ${setClause} WHERE ${whereClause}`;

      logger.db.query(query, params, 0, {
        table: this.tableName,
        operation: 'update'
      });

      const validatedParams = BaseValidator.validateSqlParams(params);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        affectedRows: result.rows.affectedRows
      });

      return result.rows.affectedRows;
    } catch (error) {
      logger.db.queryError(`UPDATE ${this.tableName}`, Object.values(data), error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Delete records matching conditions
   */
  async delete(conditions) {
    const timer = logger.timer(`${this.tableName}_delete`);

    try {
      const params = [];
      const whereClause = this.buildWhereClause(conditions, params);

      const query = `DELETE FROM ${this.tableName} WHERE ${whereClause}`;

      logger.db.query(query, params, 0, {
        table: this.tableName,
        operation: 'delete'
      });

      const validatedParams = BaseValidator.validateSqlParams(params);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        affectedRows: result.rows.affectedRows
      });

      return result.rows.affectedRows;
    } catch (error) {
      logger.db.queryError(`DELETE from ${this.tableName}`, [], error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Execute raw SQL query with proper logging and validation
   */
  async executeQuery(query, params = []) {
    const timer = logger.timer(`${this.tableName}_raw_query`);

    try {
      // Validate query for potential SQL injection
      SqlInjectionDetector.sanitize(query);

      logger.db.query(query, params, 0, {
        table: this.tableName,
        operation: 'raw_query'
      });

      const validatedParams = BaseValidator.validateSqlParams(params);
      const result = await this.db.query(query, validatedParams);

      timer.end({
        table: this.tableName,
        rowCount: Array.isArray(result.rows) ? result.rows.length : 'N/A'
      });

      return result.rows;
    } catch (error) {
      logger.db.queryError(query, params, error, timer.end().duration);
      throw error;
    }
  }

  /**
   * Execute query within a transaction
   */
  async executeInTransaction(callback) {
    return this.db.transaction(async (connection) => {
      return callback(connection);
    });
  }

  /**
   * Get paginated results with total count
   */
  async paginate(conditions = {}, options = {}) {
    const { page = 1, limit = queryConfig.defaultPageSize } = options;
    const offset = (page - 1) * limit;

    // Validate pagination parameters
    const validatedPagination = BaseValidator.validatePagination(page, limit);

    const [records, totalCount] = await Promise.all([
      this.find(conditions, { ...options, limit: validatedPagination.limit, offset }),
      this.count(conditions)
    ]);

    const totalPages = Math.ceil(totalCount / validatedPagination.limit);

    return {
      data: records,
      pagination: {
        page: validatedPagination.page,
        limit: validatedPagination.limit,
        total: totalCount,
        totalPages,
        hasNext: validatedPagination.page < totalPages,
        hasPrev: validatedPagination.page > 1
      }
    };
  }

  /**
   * Get table statistics
   */
  async getTableStats() {
    try {
      const query = `
        SELECT
          COUNT(*) as total_rows,
          MAX(created_at) as latest_entry,
          MIN(created_at) as earliest_entry
        FROM ${this.tableName}
      `;

      const result = await this.executeQuery(query);
      return result[0];
    } catch (error) {
      logger.warn(`Failed to get stats for table ${this.tableName}`, {
        error: error.message
      });
      return null;
    }
  }
}

module.exports = BaseDao;