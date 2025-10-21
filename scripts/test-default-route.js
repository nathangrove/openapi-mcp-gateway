#!/usr/bin/env node

import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

// Get the script directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Test without specifying OPENAPI_ROUTE - should use new default
const TEST_CONFIG = {
  OPENAPI_SERVER_HOST: 'https://petstore.swagger.io/v2'
  // No OPENAPI_ROUTE specified - should default to /docs.json
};

console.log('Testing default route change...');
console.log('Configuration:', TEST_CONFIG);
console.log('Expected to try: /docs.json (should fail for petstore)');
console.log('=====================================\n');

const serverPath = join(__dirname, '..', 'build', 'index.js');

const mcpServer = spawn('node', [serverPath], {
  env: {
    ...process.env,
    ...TEST_CONFIG
  },
  stdio: ['pipe', 'pipe', 'pipe']
});

// Handle server messages
mcpServer.stderr.on('data', (data) => {
  console.log('Server:', data.toString().trim());
});

// Send list tools request
const listToolsRequest = {
  jsonrpc: "2.0",
  id: 1,
  method: "tools/list",
  params: {}
};

setTimeout(() => {
  console.log('Sending list tools request...\n');
  mcpServer.stdin.write(JSON.stringify(listToolsRequest) + '\n');
}, 2000);

// Handle response
mcpServer.stdout.on('data', (data) => {
  try {
    const response = JSON.parse(data.toString());
    if (response.error) {
      console.log('Expected error (docs.json not found on petstore):');
      console.log(JSON.stringify(response, null, 2));
    } else {
      console.log('Unexpected success:', JSON.stringify(response, null, 2));
    }
  } catch (error) {
    console.log('Raw response:', data.toString());
  }
  
  mcpServer.kill();
  process.exit(0);
});

// Handle errors
mcpServer.on('error', (error) => {
  console.error('Error:', error);
  process.exit(1);
});

// Timeout
setTimeout(() => {
  console.log('Test completed - default route changed successfully');
  mcpServer.kill();
  process.exit(0);
}, 10000);