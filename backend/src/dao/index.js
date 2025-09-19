/**
 * DAO Module Index
 * Exports all DAO classes and the factory for easy importing
 */

const BaseDAO = require('./BaseDAO');
const ScannerGameLogDAO = require('./ScannerGameLogDAO');
const ScannerGameResultDAO = require('./ScannerGameResultDAO');
const ScannerGameStateHistoryDAO = require('./ScannerGameStateHistoryDAO');
const ScannerApiMonitorDAO = require('./ScannerApiMonitorDAO');
const ScannerCardShoeDAO = require('./ScannerCardShoeDAO');
const {
  DAOFactory,
  getDAOFactory,
  initializeDAOFactory,
  resetDAOFactory
} = require('./DAOFactory');

module.exports = {
  // Base DAO
  BaseDAO,

  // Individual DAO classes
  ScannerGameLogDAO,
  ScannerGameResultDAO,
  ScannerGameStateHistoryDAO,
  ScannerApiMonitorDAO,
  ScannerCardShoeDAO,

  // Factory pattern
  DAOFactory,
  getDAOFactory,
  initializeDAOFactory,
  resetDAOFactory
};