#!/usr/bin/env node

import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

// Get the script directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration for testing
const TEST_CONFIG = {
  OPENAPI_SERVER_HOST: 'https://petstore.swagger.io/v2',  // Example API
  OPENAPI_ROUTE: '/swagger.json'  // Keep as swagger.json for petstore compatibility
};

console.log('Testing OpenAPI MCP Gateway...');
console.log('Configuration:', TEST_CONFIG);
console.log('=====================================\n');

// Spawn the MCP server process - use join to get the correct path
const serverPath = join(__dirname, '..', 'build', 'index.js');
console.log('Server path:', serverPath);

const mcpServer = spawn('node', [serverPath], {
  env: {
    ...process.env,
    ...TEST_CONFIG
  },
  stdio: ['pipe', 'pipe', 'pipe']
});

// Handle server startup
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

console.log('Sending list tools request...\n');

// Send the request
mcpServer.stdin.write(JSON.stringify(listToolsRequest) + '\n');

// Handle response
mcpServer.stdout.on('data', (data) => {
  try {
    const response = JSON.parse(data.toString());
    console.log('=== TOOLS RESPONSE ===');
    console.log(JSON.stringify(response, null, 2));
    
    if (response.result && response.result.tools) {
      console.log('\n=== AVAILABLE TOOLS ===');
      response.result.tools.forEach((tool, index) => {
        console.log(tool);
        console.log(`\n${index + 1}. ${tool.name}`);
        console.log(`   Description: ${tool.description}`);
        console.log(`   Input Schema: ${JSON.stringify(tool.inputSchema, null, 2)}`);
      });
    }
  } catch (error) {
    console.log('Raw response:', data.toString());
  }
  
  // Exit after getting response
  mcpServer.kill();
  process.exit(0);
});

// Handle errors
mcpServer.on('error', (error) => {
  console.error('Error:', error);
  process.exit(1);
});

// Timeout after 30 seconds
setTimeout(() => {
  console.log('Timeout - killing server');
  mcpServer.kill();
  process.exit(1);
}, 30000);