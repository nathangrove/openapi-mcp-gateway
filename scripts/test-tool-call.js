#!/usr/bin/env node

import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

// Get the script directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const TEST_CONFIG = {
  OPENAPI_SERVER_HOST: 'https://petstore.swagger.io/v2',
  OPENAPI_ROUTE: '/swagger.json'  // Keep as swagger.json for petstore compatibility
};

console.log('Testing specific tool call: getPetById');
console.log('====================================\n');

// Spawn the MCP server process - use join to get the correct path
const serverPath = join(__dirname, '..', 'build', 'index.js');
console.log('Server path:', serverPath);

const mcpServer = spawn('node', [serverPath], {
  env: { ...process.env, ...TEST_CONFIG },
  stdio: ['pipe', 'pipe', 'pipe']
});

mcpServer.stderr.on('data', (data) => {
  console.log('Server:', data.toString().trim());
});

// Test calling a specific tool
const toolCallRequest = {
  jsonrpc: "2.0",
  id: 2,
  method: "tools/call",
  params: {
    name: "getPetById",
    arguments: {
      petId: 1  // Test with pet ID 1
    }
  }
};

setTimeout(() => {
  console.log('Calling getPetById with petId=1...\n');
  mcpServer.stdin.write(JSON.stringify(toolCallRequest) + '\n');
}, 2000);

mcpServer.stdout.on('data', (data) => {
  try {
    const response = JSON.parse(data.toString());
    console.log('=== TOOL CALL RESPONSE ===');
    console.log(JSON.stringify(response, null, 2));
  } catch (error) {
    console.log('Raw response:', data.toString());
  }
  
  mcpServer.kill();
  process.exit(0);
});

setTimeout(() => {
  mcpServer.kill();
  process.exit(1);
}, 10000);