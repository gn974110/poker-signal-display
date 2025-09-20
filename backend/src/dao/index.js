/**
 * Data Access Objects Index
 * Exports all DAO classes for easy importing
 */

const BaseDao = require('./BaseDao');
const GameLogDao = require('./GameLogDao');
const GameResultDao = require('./GameResultDao');
const GameStateHistoryDao = require('./GameStateHistoryDao');
const ApiMonitorDao = require('./ApiMonitorDao');
const CardShoeDao = require('./CardShoeDao');

module.exports = {
  BaseDao,
  GameLogDao,
  GameResultDao,
  GameStateHistoryDao,
  ApiMonitorDao,
  CardShoeDao
};