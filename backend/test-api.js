/**
 * API Test Script
 * Comprehensive testing of all API endpoints
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3002';
const API_URL = `${BASE_URL}/api`;

// Test data
const TEST_ROUND_ID = 'TEST_ROUND_001';

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(color, message) {
  console.log(`${color}${message}${colors.reset}`);
}

function logSuccess(message) {
  log(colors.green, `✅ ${message}`);
}

function logError(message) {
  log(colors.red, `❌ ${message}`);
}

function logInfo(message) {
  log(colors.blue, `ℹ️  ${message}`);
}

function logWarning(message) {
  log(colors.yellow, `⚠️  ${message}`);
}

async function testEndpoint(method, endpoint, data = null, expectedStatus = 200) {
  try {
    logInfo(`Testing ${method.toUpperCase()} ${endpoint}`);

    const config = {
      method: method.toLowerCase(),
      url: `${API_URL}${endpoint}`,
      timeout: 5000
    };

    if (data && method.toLowerCase() !== 'get') {
      config.data = data;
    } else if (data && method.toLowerCase() === 'get') {
      config.params = data;
    }

    const response = await axios(config);

    if (response.status === expectedStatus) {
      logSuccess(`${method.toUpperCase()} ${endpoint} - Status: ${response.status}`);

      // Log response structure
      if (response.data && typeof response.data === 'object') {
        const hasData = response.data.success !== undefined;
        if (hasData) {
          console.log(`   Success: ${response.data.success}`);
          if (response.data.data) {
            console.log(`   Data Type: ${Array.isArray(response.data.data) ? 'Array' : typeof response.data.data}`);
            if (Array.isArray(response.data.data)) {
              console.log(`   Array Length: ${response.data.data.length}`);
            }
          }
        }
      }
    } else {
      logWarning(`${method.toUpperCase()} ${endpoint} - Unexpected status: ${response.status} (expected ${expectedStatus})`);
    }

    return response;
  } catch (error) {
    if (error.response) {
      const status = error.response.status;
      if (status === expectedStatus) {
        logSuccess(`${method.toUpperCase()} ${endpoint} - Expected error status: ${status}`);
        return error.response;
      } else {
        logError(`${method.toUpperCase()} ${endpoint} - Status: ${status}, Message: ${error.response.data?.error?.message || error.message}`);
      }
    } else if (error.code === 'ECONNREFUSED') {
      logError(`${method.toUpperCase()} ${endpoint} - Server not running!`);
    } else {
      logError(`${method.toUpperCase()} ${endpoint} - ${error.message}`);
    }
    return null;
  }
}

async function runTests() {
  console.log(`${colors.bold}${colors.blue}`);
  console.log('==========================================');
  console.log('  Poker Signal Display API Tests');
  console.log('==========================================');
  console.log(`${colors.reset}\n`);

  // Test server availability
  logInfo('Checking server availability...');
  try {
    const response = await axios.get(BASE_URL, { timeout: 3000 });
    if (response.status === 200) {
      logSuccess('Server is running');
    }
  } catch (error) {
    logError('Server is not running! Please start the server first.');
    logError('Run: cd /Users/gary/Desktop/epic-poker-signal-display/backend && npm start');
    return;
  }

  console.log('\n' + colors.bold + '1. Health Check Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/health');
  await testEndpoint('GET', '');

  console.log('\n' + colors.bold + '2. Game List Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/rounds');
  await testEndpoint('GET', '/rounds', { page: 1, limit: 5 });
  await testEndpoint('GET', '/rounds', { page: 1, limit: 5, hasError: 'false' });

  console.log('\n' + colors.bold + '3. Game Detail Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', `/rounds/${TEST_ROUND_ID}`, null, 404); // Expected 404 for test data
  await testEndpoint('GET', '/rounds/INVALID_ID', null, 400); // Expected 400 for invalid format

  console.log('\n' + colors.bold + '4. Game Result Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', `/rounds/${TEST_ROUND_ID}/result`, null, 404);
  await testEndpoint('GET', `/rounds/${TEST_ROUND_ID}/full`, null, 404);

  console.log('\n' + colors.bold + '5. Game State History Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', `/rounds/${TEST_ROUND_ID}/states`, null, 404);

  console.log('\n' + colors.bold + '6. API Monitor Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', `/rounds/${TEST_ROUND_ID}/monitor`);

  console.log('\n' + colors.bold + '7. Search Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/rounds/search', { q: 'TEST' });
  await testEndpoint('GET', '/rounds/search', { q: 'T' }, 400); // Too short
  await testEndpoint('GET', '/rounds/search', {}, 400); // Missing query

  console.log('\n' + colors.bold + '8. Statistics Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/stats');
  await testEndpoint('GET', '/stats', { period: 'today' });
  await testEndpoint('GET', '/stats', { period: 'week' });
  await testEndpoint('GET', '/stats', { period: 'month' });
  await testEndpoint('GET', '/stats', { period: 'invalid' }, 400);

  console.log('\n' + colors.bold + '9. Result Types Endpoints' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/result-types');

  console.log('\n' + colors.bold + '10. Validation Tests' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/rounds', { page: 0 }, 400); // Invalid page
  await testEndpoint('GET', '/rounds', { limit: 150 }, 400); // Limit too high
  await testEndpoint('GET', '/rounds', { result: 'Invalid Result' }, 400); // Invalid result type

  console.log('\n' + colors.bold + '11. Error Handling Tests' + colors.reset);
  console.log('----------------------------------------');
  await testEndpoint('GET', '/nonexistent', null, 404);
  await testEndpoint('POST', '/rounds', {}, 404); // Method not allowed

  console.log('\n' + colors.bold + colors.green);
  console.log('==========================================');
  console.log('        API Tests Completed!');
  console.log('==========================================');
  console.log(colors.reset);

  logInfo('API Documentation:');
  console.log(`   GET ${API_URL}/health - 健康檢查`);
  console.log(`   GET ${API_URL}/rounds - 遊戲列表查詢`);
  console.log(`   GET ${API_URL}/rounds/search - 局號搜尋`);
  console.log(`   GET ${API_URL}/rounds/:roundId - 單一遊戲詳情`);
  console.log(`   GET ${API_URL}/rounds/:roundId/result - 遊戲結果`);
  console.log(`   GET ${API_URL}/rounds/:roundId/states - 狀態歷程`);
  console.log(`   GET ${API_URL}/rounds/:roundId/monitor - API監控資料`);
  console.log(`   GET ${API_URL}/rounds/:roundId/full - 完整遊戲資訊`);
  console.log(`   GET ${API_URL}/stats - 統計概覽`);
  console.log(`   GET ${API_URL}/result-types - 結果類型列表`);
}

// Add axios to devDependencies if not present
const checkAxios = async () => {
  try {
    require('axios');
    return true;
  } catch (error) {
    logError('axios is not installed. Please install it:');
    logError('cd /Users/gary/Desktop/epic-poker-signal-display/backend && npm install axios');
    return false;
  }
};

// Run tests if axios is available
checkAxios().then(hasAxios => {
  if (hasAxios) {
    runTests().catch(console.error);
  }
});