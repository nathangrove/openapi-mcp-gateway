# Example Configuration

## Example .env file (for local testing)

```bash
OPENAPI_SERVER_HOST=https://petstore.swagger.io/v2
OPENAPI_ROUTE=/swagger.json
```

## Example MCP Configuration for Claude Desktop

```json
{
  "mcpServers": {
    "petstore-api": {
      "command": "node",
      "args": ["/absolute/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://petstore.swagger.io/v2",
        "OPENAPI_ROUTE": "/swagger.json"
      }
    },
    "my-authenticated-api": {
      "command": "node",
      "args": ["/absolute/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://api.mycompany.com",
        "OPENAPI_ROUTE": "/api/v1/swagger.json",
        "OPENAPI_BEARER_TOKEN": "your-secret-token-here"
      }
    }
  }
}
```

## Testing with the Petstore API

The Swagger Petstore is a publicly available API perfect for testing:

```json
{
  "mcpServers": {
    "petstore": {
      "command": "node",
      "args": ["/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://petstore.swagger.io/v2",
        "OPENAPI_ROUTE": "/swagger.json"
      }
    }
  }
}
```

After configuration, you'll have access to tools like:
- `getPetById` - Find pet by ID
- `addPet` - Add a new pet to the store
- `updatePet` - Update an existing pet
- `deletePet` - Deletes a pet
- `findPetsByStatus` - Finds Pets by status
- And many more...

## Testing with Xquik

Xquik publishes an OpenAPI 3.1 spec for X/Twitter automation, trends, tweet
search, media, monitor, and webhook workflows. It uses an API key in the
`x-api-key` header.

```json
{
  "mcpServers": {
    "xquik": {
      "command": "node",
      "args": ["/path/to/openapi-mcp-gateway/build/index.js"],
      "env": {
        "OPENAPI_SERVER_HOST": "https://xquik.com",
        "OPENAPI_ROUTE": "/openapi.json",
        "OPENAPI_API_KEY": "your-api-key",
        "OPENAPI_API_KEY_HEADER": "x-api-key"
      }
    }
  }
}
```
