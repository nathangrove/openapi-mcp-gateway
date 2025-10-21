#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import axios, { AxiosInstance } from "axios";

// Configuration interface
interface ServerConfig {
  serverHost: string;
  swaggerRoute: string;
  credentials?: {
    username?: string;
    password?: string;
    bearerToken?: string;
    apiKey?: string;
    apiKeyHeader?: string;
  };
}

// OpenAPI/Swagger interfaces
interface SwaggerParameter {
  name: string;
  in: "query" | "path" | "header" | "body" | "formData";
  description?: string;
  required?: boolean;
  type?: string;
  schema?: any;
}

interface SwaggerOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: SwaggerParameter[];
  requestBody?: {
    content?: {
      [mediaType: string]: {
        schema?: any;
      };
    };
  };
}

interface SwaggerPath {
  [method: string]: SwaggerOperation;
}

interface SwaggerSpec {
  openapi?: string;
  swagger?: string;
  info?: {
    title?: string;
    description?: string;
    version?: string;
  };
  paths: {
    [path: string]: SwaggerPath;
  };
  components?: {
    schemas?: any;
  };
  definitions?: any;
  // OpenAPI 3.x servers
  servers?: Array<{
    url: string;
    description?: string;
  }>;
  // Swagger 2.0 fields
  host?: string;
  basePath?: string;
  schemes?: string[];
}

class OpenAPIMCPServer {
  private server: Server;
  private config: ServerConfig;
  private swaggerSpec: SwaggerSpec | null = null;
  private swaggerSpecCacheTime: number = 0;
  private readonly CACHE_DURATION_MS = 5 * 60 * 1000; // 5 minutes in milliseconds
  private axiosInstance: AxiosInstance;
  private tools: Tool[] = [];

  constructor() {
    this.server = new Server(
      {
        name: "openapi-mcp-gateway",
        version: "1.0.0",
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    // Read configuration from environment variables
    this.config = this.loadConfig();
    this.axiosInstance = this.createAxiosInstance();

    this.setupHandlers();
  }

  private loadConfig(): ServerConfig {
    const serverHost = process.env.OPENAPI_SERVER_HOST;
    const swaggerRoute = process.env.OPENAPI_ROUTE || "/docs.json";
    
    if (!serverHost) {
      throw new Error("OPENAPI_SERVER_HOST environment variable is required");
    }

    const config: ServerConfig = {
      serverHost,
      swaggerRoute,
    };

    // Load credentials if provided
    const username = process.env.OPENAPI_USERNAME;
    const password = process.env.OPENAPI_PASSWORD;
    const bearerToken = process.env.OPENAPI_BEARER_TOKEN;
    const apiKey = process.env.OPENAPI_API_KEY;
    const apiKeyHeader = process.env.OPENAPI_API_KEY_HEADER || "X-API-Key";

    if (username || password || bearerToken || apiKey) {
      config.credentials = {
        username,
        password,
        bearerToken,
        apiKey,
        apiKeyHeader,
      };
    }

    return config;
  }

  private createAxiosInstance(): AxiosInstance {
    const headers: any = {};

    if (this.config.credentials?.bearerToken) {
      headers["Authorization"] = `Bearer ${this.config.credentials.bearerToken}`;
    }

    if (this.config.credentials?.apiKey && this.config.credentials?.apiKeyHeader) {
      headers[this.config.credentials.apiKeyHeader] = this.config.credentials.apiKey;
    }

    const axiosConfig: any = {
      baseURL: this.config.serverHost,
      headers,
    };

    if (this.config.credentials?.username && this.config.credentials?.password) {
      axiosConfig.auth = {
        username: this.config.credentials.username,
        password: this.config.credentials.password,
      };
    }

    return axios.create(axiosConfig);
  }

  private async fetchSwaggerSpec(): Promise<void> {
    // Check if we have a cached spec that's still valid
    const now = Date.now();
    if (this.swaggerSpec && (now - this.swaggerSpecCacheTime) < this.CACHE_DURATION_MS) {
      return; // Use cached spec
    }

    try {
      const response = await this.axiosInstance.get(this.config.swaggerRoute);
      this.swaggerSpec = response.data;
      this.swaggerSpecCacheTime = now;
      this.buildTools();
    } catch (error) {
      console.error("Error fetching Swagger spec:", error);
      throw error;
    }
  }

  private getBaseUrlFromSpec(): string {
    if (!this.swaggerSpec) {
      return this.config.serverHost;
    }

    // OpenAPI 3.x - use first server URL
    if (this.swaggerSpec.servers && this.swaggerSpec.servers.length > 0) {
      return this.swaggerSpec.servers[0].url;
    }

    // Swagger 2.0 - construct from host, schemes, and basePath
    if (this.swaggerSpec.host) {
      const scheme = this.swaggerSpec.schemes?.[0] || 'https';
      const basePath = this.swaggerSpec.basePath || '';
      return `${scheme}://${this.swaggerSpec.host}${basePath}`;
    }

    // Fallback to environment variable
    return this.config.serverHost;
  }

  private buildTools(): void {
    if (!this.swaggerSpec) {
      return;
    }

    this.tools = [];

    for (const [path, pathItem] of Object.entries(this.swaggerSpec.paths)) {
      const methods = ["get", "post", "put", "patch", "delete", "options", "head"];
      
      for (const method of methods) {
        const operation = pathItem[method] as SwaggerOperation | undefined;
        
        if (!operation) {
          continue;
        }

        const operationId = operation.operationId || `${method}_${path.replace(/\//g, "_")}`;
        const summary = operation.summary || `${method.toUpperCase()} ${path}`;
        const description = operation.description || summary;

        // Build input schema
        const properties: any = {};
        const required: string[] = [];

        // Add path parameters
        const pathParams = operation.parameters?.filter(p => p.in === "path") || [];
        pathParams.forEach(param => {
          properties[param.name] = {
            type: param.type || "string",
            description: param.description || "",
          };
          if (param.required) {
            required.push(param.name);
          }
        });

        // Add query parameters
        const queryParams = operation.parameters?.filter(p => p.in === "query") || [];
        queryParams.forEach(param => {
          properties[`query_${param.name}`] = {
            type: param.type || "string",
            description: param.description || "",
          };
          if (param.required) {
            required.push(`query_${param.name}`);
          }
        });

        // Add header parameters
        const headerParams = operation.parameters?.filter(p => p.in === "header") || [];
        headerParams.forEach(param => {
          properties[`header_${param.name}`] = {
            type: param.type || "string",
            description: param.description || "",
          };
          if (param.required) {
            required.push(`header_${param.name}`);
          }
        });

        // Add request body for POST/PUT/PATCH
        if (["post", "put", "patch"].includes(method)) {
          if (operation.requestBody?.content) {
            properties["body"] = {
              type: "object",
              description: "Request body (JSON)",
            };
          } else if (operation.parameters?.some(p => p.in === "body")) {
            properties["body"] = {
              type: "object",
              description: "Request body (JSON)",
            };
          }
        }

        const tool: Tool = {
          name: operationId.replace(/[^a-zA-Z0-9_-]/g, "_"),
          description: `${description}\n\nEndpoint: ${method.toUpperCase()} ${path}`,
          inputSchema: {
            type: "object",
            properties,
            required: required.length > 0 ? required : undefined,
          },
        };

        this.tools.push(tool);
      }
    }
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      // Fetch spec if not already loaded
      if (!this.swaggerSpec) {
        await this.fetchSwaggerSpec();
      }

      return {
        tools: this.tools,
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name: toolName, arguments: args } = request.params;

      if (!this.swaggerSpec) {
        await this.fetchSwaggerSpec();
      }

      // Find the tool
      const tool = this.tools.find(t => t.name === toolName);
      if (!tool) {
        throw new Error(`Tool ${toolName} not found`);
      }

      // Extract method and path from tool description
      const endpointMatch = tool.description?.match(/Endpoint: (\w+) (.+)/);
      if (!endpointMatch) {
        throw new Error("Could not parse endpoint from tool description");
      }

      const method = endpointMatch[1].toLowerCase();
      let path = endpointMatch[2];

      // Build request
      const headers: any = {};
      const queryParams: any = {};
      let body: any = undefined;

      // Process arguments
      for (const [key, value] of Object.entries(args || {})) {
        if (key.startsWith("query_")) {
          queryParams[key.substring(6)] = value;
        } else if (key.startsWith("header_")) {
          headers[key.substring(7)] = value;
        } else if (key === "body") {
          body = value;
        } else {
          // Path parameter
          path = path.replace(`{${key}}`, String(value));
        }
      }

      try {
        // Get the base URL from the spec (this may be different from the axios instance baseURL)
        const baseUrl = this.getBaseUrlFromSpec();
        const response = await this.axiosInstance.request({
          method,
          url: path,
          baseURL: baseUrl,
          headers,
          params: queryParams,
          data: body,
        });

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                status: response.status,
                statusText: response.statusText,
                headers: response.headers,
                data: response.data,
              }, null, 2),
            },
          ],
        };
      } catch (error: any) {
        const errorResponse = {
          error: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
        };

        console.error("Error during API request:", errorResponse);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(errorResponse, null, 2),
            },
          ],
          isError: true,
        };
      }
    });
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("OpenAPI MCP Gateway running on stdio");
  }
}

// Run the server
const server = new OpenAPIMCPServer();
server.run().catch(console.error);
