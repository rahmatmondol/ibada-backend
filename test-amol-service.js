
const amolService = require('./services/amolService');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function test() {
  try {
    await connectDatabase();
    console.log('Testing getAmols with defaults...');
    const result = await amolService.getAmols({});
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (error) {
    console.error('Test Failed:', error);
  } finally {
    await disconnectDatabase();
  }
}

test();
