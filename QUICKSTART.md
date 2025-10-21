# OpenAPI MCP Gateway - Quick Start

## What is this?

This MCP server acts as a bridge between OpenAPI documented APIs and Large Language Models. It:

1. Fetches your API's OpenAPI specification
2. Parses all endpoints, parameters, and descriptions
3. Creates MCP tools for each endpoint
4. Allows LLMs to call your API endpoints naturally

## Project Structure

```
openapi-mcp-gateway/
├── src/
│   └── index.ts          # Main MCP server implementation
├── build/                # Compiled JavaScript output
│   └── index.js          # Entry point for the MCP server
├── package.json          # Node.js dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── README.md             # Full documentation
├── EXAMPLES.md           # Configuration examples
└── mcp-config-template.json  # Template for MCP client config
```

## Integration Steps

### Step 1: Configure Environment Variables

Choose one of these methods:

**Option A: Environment Variables (for testing)**
```bash
export OPENAPI_SERVER_HOST="https://api.example.com"
export OPENAPI_ROUTE="/swagger.json"
export OPENAPI_BEARER_TOKEN="your-token"  # Optional
npm start
```

**Option B: MCP Client Configuration (for production)**

Edit your MCP client's configuration file:

- **Claude Desktop**: `~/Library/Application Support/Claude/claude_desktop_config.json` (Mac) or `%APPDATA%/Claude/claude_desktop_config.json` (Windows)
- **Cline/Other**: Usually in `.mcp/settings.json`

```json
{
  "mcpServers": {
    "my-api": {
      "command": "node",
      "args": ["/absolute/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://api.example.com",
        "OPENAPI_ROUTE": "/api/swagger.json",
        "OPENAPI_BEARER_TOKEN": "your-secret-token"
      }
    }
  }
}
```

### Step 2: Restart Your MCP Client

After adding the configuration, restart Claude Desktop, Cline, or your MCP client.

### Step 3: Verify Tools Are Available

In your LLM interface, the API endpoints should now appear as available tools. You can ask questions like:

- "What tools do you have available?"
- "Can you list all the users?"
- "Create a new resource with these details..."

## Authentication Options

### No Authentication
```json
"env": {
  "OPENAPI_SERVER_HOST": "https://api.example.com"
}
```

### Basic Auth
```json
"env": {
  "OPENAPI_SERVER_HOST": "https://api.example.com",
  "OPENAPI_USERNAME": "admin",
  "OPENAPI_PASSWORD": "secret"
}
```

### Bearer Token
```json
"env": {
  "OPENAPI_SERVER_HOST": "https://api.example.com",
  "OPENAPI_BEARER_TOKEN": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### API Key
```json
"env": {
  "OPENAPI_SERVER_HOST": "https://api.example.com",
  "OPENAPI_API_KEY": "your-api-key-here",
  "OPENAPI_API_KEY_HEADER": "X-API-Key"
}
```

## How Parameters Work

When the LLM calls an API endpoint, parameters are handled as follows:

- **Path parameters** (e.g., `/users/{id}`) → Direct arguments: `{ "id": "123" }`
- **Query parameters** (e.g., `?limit=10`) → Prefixed: `{ "query_limit": 10 }`
- **Headers** (e.g., `X-Custom: value`) → Prefixed: `{ "header_X_Custom": "value" }`
- **Request body** (POST/PUT/PATCH) → Single object: `{ "body": {...} }`

## Troubleshooting

### Server won't start
- Check that `OPENAPI_SERVER_HOST` is set
- Verify the URL is accessible
- Check credentials if authentication is required

### No tools appear
- Verify the OpenAPI spec is accessible at the configured route
- Check the spec is valid JSON
- Look at MCP client logs for error messages

### API calls fail
- Verify authentication credentials are correct
- Check the API endpoint is actually available
- Review the response in the MCP client for specific error details

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode (rebuild on file changes)
npm run watch
```

## Next Steps

1. ✅ Project is built and ready to use
2. Configure with your API details
3. Add to your MCP client configuration
4. Start using your API through natural language!

See `README.md` for complete documentation and `EXAMPLES.md` for more configuration examples.
