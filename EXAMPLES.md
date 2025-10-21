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
