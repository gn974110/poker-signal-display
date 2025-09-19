/**
 * Base DAO Class
 * Provides common Data Access Object functionality for all scanner database tables
 * Acts as an abstraction layer between models and controllers
 */

const { executeQuery, executeTransaction } = require('../../../database/config/database');

class BaseDAO {
  constructor(model) {
    this.model = model;
  }

  /**
   * Get model instance
   * @returns {Object} Model instance
   */
  getModel() {
    return this.model;
  }

  /**
   * Find record by ID
   * @param {String} id - Record ID
   * @param {Array} fields - Fields to select (optional)
   * @returns {Object|null} Found record or null
   */
  async findById(id, fields = ['*']) {
    try {
      return await this.model.findById(id, fields);
    } catch (error) {
      throw new Error(`DAO findById failed: ${error.message}`);
    }
  }

  /**
   * Find records with conditions
   * @param {Object} conditions - Where conditions
   * @param {Object} options - Query options (fields, orderBy, limit, offset)
   * @returns {Array} Found records
   */
  async find(conditions = {}, options = {}) {
    try {
      return await this.model.find(conditions, options);
    } catch (error) {
      throw new Error(`DAO find failed: ${error.message}`);
    }
  }

  /**
   * Count records with conditions
   * @param {Object} conditions - Where conditions
   * @returns {Number} Record count
   */
  async count(conditions = {}) {
    try {
      return await this.model.count(conditions);
    } catch (error) {
      throw new Error(`DAO count failed: ${error.message}`);
    }
  }

  /**
   * Create new record
   * @param {Object} data - Record data
   * @returns {Object} Created record
   */
  async create(data) {
    try {
      return await this.model.create(data);
    } catch (error) {
      throw new Error(`DAO create failed: ${error.message}`);
    }
  }

  /**
   * Update record by ID
   * @param {String} id - Record ID
   * @param {Object} data - Update data
   * @returns {Object|null} Updated record
   */
  async update(id, data) {
    try {
      return await this.model.update(id, data);
    } catch (error) {
      throw new Error(`DAO update failed: ${error.message}`);
    }
  }

  /**
   * Delete record by ID
   * @param {String} id - Record ID
   * @returns {Boolean} Success status
   */
  async delete(id) {
    try {
      return await this.model.delete(id);
    } catch (error) {
      throw new Error(`DAO delete failed: ${error.message}`);
    }
  }

  /**
   * Execute raw query with parameters
   * @param {String} query - SQL query
   * @param {Array} params - Query parameters
   * @returns {Array} Query result
   */
  async executeRaw(query, params = []) {
    try {
      return await this.model.executeRaw(query, params);
    } catch (error) {
      throw new Error(`DAO executeRaw failed: ${error.message}`);
    }
  }

  /**
   * Create multiple records in a transaction
   * @param {Array} recordsData - Array of record data
   * @returns {Array} Created records
   */
  async createBatch(recordsData) {
    if (!Array.isArray(recordsData) || recordsData.length === 0) {
      throw new Error('Records data must be a non-empty array');
    }

    try {
      const queries = [];
      const results = [];

      for (const data of recordsData) {
        // Validate data
        const validation = this.model.validate(data);
        if (!validation.isValid) {
          throw new Error(`Validation failed: ${validation.errors.map(e => e.message).join(', ')}`);
        }

        const dbData = this.model.toDatabase(validation.data);
        const fields = Object.keys(dbData);
        const placeholders = fields.map(() => '?').join(', ');
        const values = Object.values(dbData);

        queries.push({
          query: `INSERT INTO ${this.model.tableName} (${fields.join(', ')}) VALUES (${placeholders})`,
          params: values
        });
      }

      const transactionResult = await executeTransaction(queries);
      if (!transactionResult.success) {
        throw new Error(`Batch create transaction failed: ${transactionResult.error}`);
      }

      // Fetch created records if they have identifiable IDs
      for (let i = 0; i < recordsData.length; i++) {
        const data = recordsData[i];
        const primaryKey = this.model.getPrimaryKey();
        const id = data[primaryKey] || transactionResult.data[i].insertId;

        if (id) {
          const created = await this.findById(id);
          if (created) {
            results.push(created);
          }
        }
      }

      return results;
    } catch (error) {
      throw new Error(`DAO createBatch failed: ${error.message}`);
    }
  }

  /**
   * Update multiple records in a transaction
   * @param {Array} updates - Array of {id, data} objects
   * @returns {Array} Updated records
   */
  async updateBatch(updates) {
    if (!Array.isArray(updates) || updates.length === 0) {
      throw new Error('Updates must be a non-empty array');
    }

    try {
      const queries = [];
      const results = [];

      for (const { id, data } of updates) {
        if (!id || !data) {
          throw new Error('Each update must have id and data properties');
        }

        // Validate data
        const validation = this.model.validate(data, { allowUnknown: true });
        if (!validation.isValid) {
          throw new Error(`Validation failed for ID ${id}: ${validation.errors.map(e => e.message).join(', ')}`);
        }

        const dbData = this.model.toDatabase(validation.data);
        const fields = Object.keys(dbData);
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const values = [...Object.values(dbData), id];

        queries.push({
          query: `UPDATE ${this.model.tableName} SET ${setClause} WHERE ${this.model.getPrimaryKey()} = ?`,
          params: values
        });
      }

      const transactionResult = await executeTransaction(queries);
      if (!transactionResult.success) {
        throw new Error(`Batch update transaction failed: ${transactionResult.error}`);
      }

      // Fetch updated records
      for (const { id } of updates) {
        const updated = await this.findById(id);
        if (updated) {
          results.push(updated);
        }
      }

      return results;
    } catch (error) {
      throw new Error(`DAO updateBatch failed: ${error.message}`);
    }
  }

  /**
   * Delete multiple records in a transaction
   * @param {Array} ids - Array of record IDs
   * @returns {Number} Number of deleted records
   */
  async deleteBatch(ids) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('IDs must be a non-empty array');
    }

    try {
      const queries = ids.map(id => ({
        query: `DELETE FROM ${this.model.tableName} WHERE ${this.model.getPrimaryKey()} = ?`,
        params: [id]
      }));

      const transactionResult = await executeTransaction(queries);
      if (!transactionResult.success) {
        throw new Error(`Batch delete transaction failed: ${transactionResult.error}`);
      }

      // Sum up affected rows
      return transactionResult.data.reduce((total, result) => total + (result.affectedRows || 0), 0);
    } catch (error) {
      throw new Error(`DAO deleteBatch failed: ${error.message}`);
    }
  }

  /**
   * Check if record exists by ID
   * @param {String} id - Record ID
   * @returns {Boolean} True if record exists
   */
  async exists(id) {
    try {
      const record = await this.findById(id, [this.model.getPrimaryKey()]);
      return record !== null;
    } catch (error) {
      throw new Error(`DAO exists failed: ${error.message}`);
    }
  }

  /**
   * Get paginated results with filters
   * @param {Object} filters - Filter conditions
   * @param {Object} pagination - Pagination options
   * @returns {Object} Paginated results with metadata
   */
  async paginate(filters = {}, pagination = {}) {
    const {
      page = 1,
      limit = 20,
      orderBy = this.model.getPrimaryKey(),
      orderDirection = 'DESC'
    } = pagination;

    const offset = (page - 1) * limit;

    try {
      // Get total count
      const total = await this.count(filters);

      // Get paginated data
      const data = await this.find(filters, {
        orderBy: `${orderBy} ${orderDirection}`,
        limit,
        offset
      });

      return {
        data,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page * limit < total,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      throw new Error(`DAO paginate failed: ${error.message}`);
    }
  }

  /**
   * Execute a function within a transaction context
   * @param {Function} fn - Function to execute within transaction
   * @returns {*} Function result
   */
  async withTransaction(fn) {
    const pool = this.model.getPool();
    const connection = await pool.getConnection();

    try {
      await connection.beginTransaction();

      // Execute function with connection context
      const result = await fn(connection);

      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw new Error(`Transaction failed: ${error.message}`);
    } finally {
      connection.release();
    }
  }
}

module.exports = BaseDAO;