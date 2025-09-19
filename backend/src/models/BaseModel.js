/**
 * Base Model Class
 * Provides common functionality for all scanner database models
 */

const { executeQuery, executeTransaction, pool } = require('../../database/config/database');
const Joi = require('joi');

class BaseModel {
  constructor(tableName, schema) {
    this.tableName = tableName;
    this.schema = schema;
  }

  /**
   * Validate data against the model schema
   * @param {Object} data - Data to validate
   * @param {Object} options - Validation options
   * @returns {Object} Validation result
   */
  validate(data, options = {}) {
    const result = this.schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      ...options
    });

    return {
      isValid: !result.error,
      data: result.value,
      errors: result.error ? result.error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      })) : []
    };
  }

  /**
   * Transform database row to model object
   * @param {Object} row - Database row
   * @returns {Object} Transformed object
   */
  transform(row) {
    if (!row) return null;

    // Convert MySQL datetime strings to Date objects
    const transformed = { ...row };
    for (const [key, value] of Object.entries(transformed)) {
      if (value && typeof value === 'string' && this._isDateTimeField(key)) {
        transformed[key] = new Date(value);
      }
      // Parse JSON fields
      if (value && typeof value === 'string' && this._isJsonField(key)) {
        try {
          transformed[key] = JSON.parse(value);
        } catch (e) {
          // Keep as string if JSON parsing fails
        }
      }
    }

    return transformed;
  }

  /**
   * Transform model object to database format
   * @param {Object} data - Model data
   * @returns {Object} Database-ready object
   */
  toDatabase(data) {
    const dbData = { ...data };

    for (const [key, value] of Object.entries(dbData)) {
      // Convert Date objects to MySQL datetime format
      if (value instanceof Date) {
        dbData[key] = value.toISOString().slice(0, 19).replace('T', ' ');
      }
      // Convert objects/arrays to JSON strings
      if (value && typeof value === 'object' && !(value instanceof Date) && this._isJsonField(key)) {
        dbData[key] = JSON.stringify(value);
      }
    }

    return dbData;
  }

  /**
   * Find record by ID
   * @param {String} id - Record ID
   * @param {Array} fields - Fields to select (optional)
   * @returns {Object|null} Found record or null
   */
  async findById(id, fields = ['*']) {
    const fieldsStr = Array.isArray(fields) ? fields.join(', ') : fields;
    const query = `SELECT ${fieldsStr} FROM ${this.tableName} WHERE ${this.getPrimaryKey()} = ? LIMIT 1`;

    const result = await executeQuery(query, [id]);
    if (!result.success || result.data.length === 0) {
      return null;
    }

    return this.transform(result.data[0]);
  }

  /**
   * Find records with conditions
   * @param {Object} conditions - Where conditions
   * @param {Object} options - Query options (fields, orderBy, limit, offset)
   * @returns {Array} Found records
   */
  async find(conditions = {}, options = {}) {
    const {
      fields = ['*'],
      orderBy = null,
      limit = null,
      offset = null
    } = options;

    const fieldsStr = Array.isArray(fields) ? fields.join(', ') : fields;
    let query = `SELECT ${fieldsStr} FROM ${this.tableName}`;
    const params = [];

    // Build WHERE clause
    if (Object.keys(conditions).length > 0) {
      const whereClause = Object.keys(conditions)
        .map(key => `${key} = ?`)
        .join(' AND ');
      query += ` WHERE ${whereClause}`;
      params.push(...Object.values(conditions));
    }

    // Add ORDER BY
    if (orderBy) {
      query += ` ORDER BY ${orderBy}`;
    }

    // Add LIMIT and OFFSET
    if (limit) {
      query += ` LIMIT ?`;
      params.push(limit);

      if (offset) {
        query += ` OFFSET ?`;
        params.push(offset);
      }
    }

    const result = await executeQuery(query, params);
    if (!result.success) {
      throw new Error(`Query failed: ${result.error}`);
    }

    return result.data.map(row => this.transform(row));
  }

  /**
   * Count records with conditions
   * @param {Object} conditions - Where conditions
   * @returns {Number} Record count
   */
  async count(conditions = {}) {
    let query = `SELECT COUNT(*) as count FROM ${this.tableName}`;
    const params = [];

    if (Object.keys(conditions).length > 0) {
      const whereClause = Object.keys(conditions)
        .map(key => `${key} = ?`)
        .join(' AND ');
      query += ` WHERE ${whereClause}`;
      params.push(...Object.values(conditions));
    }

    const result = await executeQuery(query, params);
    if (!result.success) {
      throw new Error(`Count query failed: ${result.error}`);
    }

    return result.data[0].count;
  }

  /**
   * Create new record
   * @param {Object} data - Record data
   * @returns {Object} Created record
   */
  async create(data) {
    // Validate data
    const validation = this.validate(data);
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    const dbData = this.toDatabase(validation.data);
    const fields = Object.keys(dbData);
    const placeholders = fields.map(() => '?').join(', ');
    const values = Object.values(dbData);

    const query = `INSERT INTO ${this.tableName} (${fields.join(', ')}) VALUES (${placeholders})`;

    const result = await executeQuery(query, values);
    if (!result.success) {
      throw new Error(`Insert failed: ${result.error}`);
    }

    // Return the created record
    const primaryKey = this.getPrimaryKey();
    const id = data[primaryKey] || result.data.insertId;
    return await this.findById(id);
  }

  /**
   * Update record by ID
   * @param {String} id - Record ID
   * @param {Object} data - Update data
   * @returns {Object|null} Updated record
   */
  async update(id, data) {
    // Validate data (partial validation for updates)
    const validation = this.validate(data, { allowUnknown: true });
    if (!validation.isValid) {
      throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
    }

    const dbData = this.toDatabase(validation.data);
    const fields = Object.keys(dbData);
    const setClause = fields.map(field => `${field} = ?`).join(', ');
    const values = [...Object.values(dbData), id];

    const query = `UPDATE ${this.tableName} SET ${setClause} WHERE ${this.getPrimaryKey()} = ?`;

    const result = await executeQuery(query, values);
    if (!result.success) {
      throw new Error(`Update failed: ${result.error}`);
    }

    return await this.findById(id);
  }

  /**
   * Delete record by ID
   * @param {String} id - Record ID
   * @returns {Boolean} Success status
   */
  async delete(id) {
    const query = `DELETE FROM ${this.tableName} WHERE ${this.getPrimaryKey()} = ?`;

    const result = await executeQuery(query, [id]);
    if (!result.success) {
      throw new Error(`Delete failed: ${result.error}`);
    }

    return result.data.affectedRows > 0;
  }

  /**
   * Execute raw query with parameters
   * @param {String} query - SQL query
   * @param {Array} params - Query parameters
   * @returns {Object} Query result
   */
  async executeRaw(query, params = []) {
    const result = await executeQuery(query, params);
    if (!result.success) {
      throw new Error(`Raw query failed: ${result.error}`);
    }

    return result.data.map(row => this.transform(row));
  }

  /**
   * Get the primary key field name (override in subclasses if different)
   * @returns {String} Primary key field name
   */
  getPrimaryKey() {
    return 'id';
  }

  /**
   * Check if field is a datetime field (override in subclasses)
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if datetime field
   */
  _isDateTimeField(fieldName) {
    const dateTimeFields = ['created_at', 'updated_at', 'timestamp', 'start_time', 'end_time'];
    return dateTimeFields.includes(fieldName);
  }

  /**
   * Check if field is a JSON field (override in subclasses)
   * @param {String} fieldName - Field name
   * @returns {Boolean} True if JSON field
   */
  _isJsonField(fieldName) {
    const jsonFields = ['card_info', 'banker_cards', 'player_cards'];
    return jsonFields.includes(fieldName);
  }

  /**
   * Get connection pool for advanced operations
   * @returns {Object} MySQL connection pool
   */
  getPool() {
    return pool;
  }
}

module.exports = BaseModel;