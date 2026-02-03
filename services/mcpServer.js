const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

// Debugging note: Zod version check
console.error("Zod version check:", require("zod/package.json").version);

const amolAdminService = require("./amolAdminService");

// Initialize MCP Server
const server = new McpServer({
  name: "ibadah-amol-admin",
  version: "1.0.1",
});

/**
 * Register Amol Management Tools
 */

// Get Amols
server.tool(
  "getAmols",
  z.object({
    page: z.number().optional(),
    limit: z.number().optional(),
    category: z.string().optional(),
    type: z.string().optional(),
    search: z.string().optional(),
    status: z.string().optional(),
  }),
  async ({ page, limit, category, type, search, status }) => {
    try {
      const result = await amolAdminService.getAmols({
        page,
        limit,
        category,
        type,
        search,
        status,
        userId: "system-admin",
      });
      return {
        content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: `Error: ${error.message}\nStack: ${error.stack}\nDetails: ${JSON.stringify(error)}` }],
      };
    }
  }
);

// Get Single Amol
server.tool(
  "getAmol",
  z.object({
    id: z.string(),
  }),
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
  z.object({
    title: z.string(),
    description: z.string().optional(),
    amolType: z.string().optional(),
    targetCount: z.number().optional(),
    rewardPoints: z.number().optional(),
    isActive: z.boolean().optional(),
    canGroup: z.boolean().optional(),
    categoryId: z.string().optional(),
  }),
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
  z.object({
    id: z.string(),
    title: z.string().optional(),
    description: z.string().optional(),
    targetCount: z.number().optional(),
    rewardPoints: z.number().optional(),
    isActive: z.boolean().optional(),
  }),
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
  z.object({
    id: z.string(),
  }),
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
  z.object({
    includeChildren: z.boolean().optional(),
  }),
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
  z.object({
    name: z.string(),
    description: z.string().optional(),
  }),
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
  z.object({}),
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
  z.object({}),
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
  z.object({
    surahNumber: z.number(),
  }),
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
  z.object({
    number: z.number(),
    metadata: z.record(z.any()),
  }),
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
  z.object({
    editionId: z.string(),
    number: z.number(),
    totalPoints: z.number().optional(),
    hadith: z.string().optional(),
  }),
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