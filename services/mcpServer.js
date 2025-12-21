const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");
require("dotenv").config(); // Load environment variables
const amolAdminService = require("./amolAdminService");

// Initialize MCP Server
const server = new McpServer({
  name: "ibadah-amol-admin",
  version: "1.0.0",
});

/**
 * Register Amol Management Tools
 */

// Get Amols
server.tool(
  "getAmols",
  "Retrieve a list of Amols with optional filtering and pagination",
  {
    page: z.number().optional().describe("Page number (default 1)"),
    limit: z.number().optional().describe("Items per page (default 20)"),
    category: z.string().optional().describe("Filter by category ID"),
    type: z.string().optional().describe("Filter by Amol type"),
    search: z.string().optional().describe("Search term for title/description"),
    status: z.string().optional().describe("Filter by status"),
  },
  async ({ page, limit, category, type, search, status }) => {
    try {
      const result = await amolAdminService.getAmols({
        page,
        limit,
        category,
        type,
        search,
        status,
        userId: "system-admin", // MCP acts as super admin
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Get Single Amol
server.tool(
  "getAmol",
  "Get details of a specific Amol by ID",
  {
    id: z.string().describe("The ID of the Amol"),
  },
  async ({ id }) => {
    try {
      const result = await amolAdminService.getAmolById(id, "system-admin");
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Create Amol
server.tool(
  "createAmol",
  "Create a new Amol",
  {
    title: z.string().describe("Title of the Amol"),
    description: z.string().optional().describe("Description of the Amol"),
    amolType: z.string().optional().default("one_time").describe("Type of Amol"),
    targetCount: z.number().optional().describe("Target count"),
    rewardPoints: z.number().optional().describe("Reward points"),
    isActive: z.boolean().optional().describe("Is active"),
    canGroup: z.boolean().optional().describe("Can group"),
    categoryId: z.string().optional().describe("Category ID"),
  },
  async (args) => {
    try {
      const result = await amolAdminService.createAmol({
        ...args,
        createdBy: "system-admin",
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Update Amol
server.tool(
  "updateAmol",
  "Update an existing Amol",
  {
    id: z.string().describe("The ID of the Amol to update"),
    title: z.string().optional(),
    description: z.string().optional(),
    targetCount: z.number().optional(),
    rewardPoints: z.number().optional(),
    isActive: z.boolean().optional(),
  },
  async ({ id, ...updateData }) => {
    try {
      const result = await amolAdminService.updateAmol(id, updateData);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Delete Amol
server.tool(
  "deleteAmol",
  "Delete an Amol",
  {
    id: z.string().describe("The ID of the Amol to delete"),
  },
  async ({ id }) => {
    try {
      await amolAdminService.deleteAmol(id);
      return {
        content: [{ type: "text", text: "Amol deleted successfully" }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

/**
 * Register Category Management Tools
 */

// Get Categories
server.tool(
  "getAmolCategories",
  "Get all Amol categories",
  {
    includeChildren: z.boolean().optional().describe("Include subcategories"),
  },
  async ({ includeChildren }) => {
    try {
      const result = await amolAdminService.getCategories({
        includeChildren,
        onlyRoots: false,
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Create Category
server.tool(
  "createAmolCategory",
  "Create a new Amol category",
  {
    name: z.string().describe("Name of the category"),
    description: z.string().optional().describe("Description"),
  },
  async (args) => {
    try {
      const result = await amolAdminService.createCategory(args);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

/**
 * Register Quran Management Tools
 */

// Get Juzs
server.tool(
  "getJuzs",
  "Get all Juzs",
  {},
  async () => {
    try {
      const result = await amolAdminService.getJuzs();
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Get Surahs
server.tool(
  "getSurahs",
  "Get all Surahs",
  {},
  async () => {
    try {
      const result = await amolAdminService.getSurahs();
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Get Ayahs by Surah
server.tool(
  "getAyahsBySurah",
  "Get Ayahs for a specific Surah",
  {
    surahNumber: z.number().describe("The number of the Surah"),
  },
  async ({ surahNumber }) => {
    try {
      const result = await amolAdminService.getAyah(surahNumber);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Set Surah Metadata
server.tool(
  "setSurahMetadata",
  "Update metadata for a Surah",
  {
    number: z.number().describe("Surah number"),
    metadata: z.record(z.any()).describe("Metadata object"),
  },
  async ({ number, metadata }) => {
    try {
      const result = await amolAdminService.setSurahMetadata(number, metadata);
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Import Surah from Edition
server.tool(
  "importSurahFromEdition",
  "Import a Surah from a specific edition",
  {
    editionId: z.string().describe("Edition ID"),
    number: z.number().describe("Surah number"),
    totalPoints: z.number().optional(),
    hadith: z.string().optional(),
  },
  async ({ editionId, number, totalPoints, hadith }) => {
    try {
      const result = await amolAdminService.importSurahFromEdition(
        editionId,
        number,
        totalPoints,
        hadith
      );
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}` }],
      };
    }
  }
);

// Allow running as standalone if executed directly
if (require.main === module) {
  async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("MCP Server running on stdio");
  }

  main().catch((error) => {
    console.error("Fatal error in MCP server:", error);
    process.exit(1);
  });
}

module.exports = server;
