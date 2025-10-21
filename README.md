# OpenAPI MCP Gateway

An MCP (Model Context Protocol) server that dynamically exposes OpenAPI endpoints as tools for Large Language Models.

## Features

- 🔄 Automatically fetches and parses OpenAPI specifications
- 🛠️ Dynamically generates MCP tools from API endpoints
- 🔐 Supports multiple authentication methods:
  - Basic Authentication (username/password)
  - Bearer Token
  - API Key (custom header)
- 📝 Preserves endpoint descriptions and parameter details
- 🚀 Works with both OpenAPI 3.x and Swagger 2.x specifications

## Installation

```bash
npm install
npm run build
```

## Configuration

The server is configured via environment variables:

### Required Environment Variables

- `OPENAPI_SERVER_HOST` - The base URL of your API server (e.g., `https://api.example.com`)

### Optional Environment Variables

- `OPENAPI_ROUTE` - Path to the OpenAPI spec (default: `/docs.json`)
- `OPENAPI_USERNAME` - Username for Basic Authentication
- `OPENAPI_PASSWORD` - Password for Basic Authentication
- `OPENAPI_BEARER_TOKEN` - Bearer token for Authorization header
- `OPENAPI_API_KEY` - API key value
- `OPENAPI_API_KEY_HEADER` - Header name for API key (default: `X-API-Key`)

## Usage

### Running Directly

```bash
export OPENAPI_SERVER_HOST="https://api.example.com"
export OPENAPI_ROUTE="/api/swagger.json"
export OPENAPI_BEARER_TOKEN="your-token-here"

npm start
```

### Using with Claude Desktop

Add to your Claude Desktop configuration file:

**MacOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "openapi-gateway": {
      "command": "node",
      "args": ["/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://api.example.com",
        "OPENAPI_ROUTE": "/swagger.json",
        "OPENAPI_BEARER_TOKEN": "your-token-here"
      }
    }
  }
}
```

### Using with Cline or Other MCP Clients

Add to your MCP settings file (usually `.mcp/settings.json`):

```json
{
  "mcpServers": {
    "openapi-gateway": {
      "command": "node",
      "args": ["/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://api.example.com",
        "OPENAPI_ROUTE": "/api/docs/swagger.json"
      }
    }
  }
}
```

## Authentication Examples

### Basic Authentication

```json
{
  "env": {
    "OPENAPI_SERVER_HOST": "https://api.example.com",
    "OPENAPI_USERNAME": "admin",
    "OPENAPI_PASSWORD": "secret"
  }
}
```

### Bearer Token

```json
{
  "env": {
    "OPENAPI_SERVER_HOST": "https://api.example.com",
    "OPENAPI_BEARER_TOKEN": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### API Key

```json
{
  "env": {
    "OPENAPI_SERVER_HOST": "https://api.example.com",
    "OPENAPI_API_KEY": "your-api-key",
    "OPENAPI_API_KEY_HEADER": "X-API-Key"
  }
}
```

## How It Works

1. **Initialization**: The server reads configuration from environment variables
2. **Spec Fetching**: On first tool list request, it fetches the OpenAPI specification from the configured endpoint
3. **Tool Generation**: Each API endpoint becomes an MCP tool with:
   - Operation ID or auto-generated name
   - Description from the Swagger spec
   - Input schema based on parameters (path, query, header, body)
4. **Tool Execution**: When a tool is called:
   - Parameters are extracted and categorized
   - HTTP request is built with proper headers, query params, and body
   - Response is returned with status, headers, and data

## Tool Naming

Tools are named using the `operationId` from the Swagger spec, or auto-generated from the HTTP method and path. For example:

- `getUserById` - from operationId
- `get__api_users__id_` - auto-generated from GET /api/users/{id}

## Parameter Handling

- **Path parameters**: Direct arguments (e.g., `id` for `/users/{id}`)
- **Query parameters**: Prefixed with `query_` (e.g., `query_limit`, `query_offset`)
- **Header parameters**: Prefixed with `header_` (e.g., `header_X_Custom_Header`)
- **Request body**: Single `body` argument for POST/PUT/PATCH requests

## Response Format

All responses are returned as JSON with:
- `status`: HTTP status code
- `statusText`: HTTP status text
- `headers`: Response headers
- `data`: Response body

Error responses include:
- `error`: Error message
- `status`, `statusText`, `data`: From the error response (if available)

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode (auto-rebuild on changes)
npm run watch
```

## License

MIT
