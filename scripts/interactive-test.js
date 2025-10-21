#!/usr/bin/env node

import { spawn } from 'child_process';
import readline from 'readline';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

// Get the script directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration - you can modify these for different APIs
const TEST_CONFIG = {
  OPENAPI_SERVER_HOST: 'https://petstore.swagger.io/v2',
  OPENAPI_ROUTE: '/swagger.json'  // Keep as swagger.json for petstore compatibility
};

console.log('Interactive OpenAPI MCP Gateway Tester');
console.log('=====================================');
console.log('Configuration:', TEST_CONFIG);
console.log('\nStarting MCP server...\n');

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

let requestId = 1;

// Handle server messages
mcpServer.stderr.on('data', (data) => {
  console.log('🔧 Server:', data.toString().trim());
});

// Handle responses
mcpServer.stdout.on('data', (data) => {
  try {
    const response = JSON.parse(data.toString());
    console.log('\n📤 Response:');
    console.log(JSON.stringify(response, null, 2));
    
    if (response.result && response.result.tools) {
      console.log('\n🔨 Available Tools Summary:');
      response.result.tools.forEach((tool, index) => {
        console.log(`  ${index + 1}. ${tool.name} - ${tool.description.split('\n')[0]}`);
      });
    }
  } catch (error) {
    console.log('📤 Raw response:', data.toString());
  }
  console.log('\n> Enter command (list, call <toolname>, exit):');
});

// Interactive CLI
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('> Enter command (list, call <toolname>, exit):');

rl.on('line', (input) => {
  const command = input.trim();
  
  if (command.toLowerCase() === 'exit') {
    mcpServer.kill();
    rl.close();
    process.exit(0);
  } else if (command.toLowerCase() === 'list') {
    const request = {
      jsonrpc: "2.0",
      id: requestId++,
      method: "tools/list",
      params: {}
    };
    console.log('\n📥 Sending:', JSON.stringify(request));
    mcpServer.stdin.write(JSON.stringify(request) + '\n');
  } else if (command.toLowerCase().startsWith('call ')) {
    const toolName = command.substring(5);
    const request = {
      jsonrpc: "2.0",
      id: requestId++,
      method: "tools/call",
      params: {
        name: toolName,
        arguments: {}
      }
    };
    console.log('\n📥 Sending:', JSON.stringify(request));
    mcpServer.stdin.write(JSON.stringify(request) + '\n');
  } else {
    console.log('Commands: list, call <toolname>, exit');
    console.log('> ');
  }
});

// Handle process cleanup
process.on('SIGINT', () => {
  mcpServer.kill();
  rl.close();
  process.exit(0);
});