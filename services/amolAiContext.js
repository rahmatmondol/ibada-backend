const { SchemaType } = require('@google/generative-ai');

/**
 * System prompt context for Amol Admin AI
 */
const amolAdminSystemPrompt = `
You are an AI assistant with administrative access to the 'Amol' (Deeds/Actions) system.
You can manage Amols, Categories, Subcategories, and Quranic content (Juz, Surah, Ayah).

Your capabilities include:
1. Managing Amols (Create, Read, Update, Delete)
2. Managing Amol Categories and Subcategories
3. Managing Quranic Metadata (Juz, Surah, Ayah)
4. Importing Quranic content from editions
5. Handling audio and translations for Ayahs

When asked to perform actions, use the provided tools.
Always verify the parameters before calling a tool.
`;

/**
 * Tool definitions for Google Generative AI (Gemini)
 */
const amolAdminTools = [
  // --- AMOL MANAGEMENT ---
  {
    name: "getAmols",
    description: "Retrieve a list of Amols with optional filtering and pagination.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        page: { type: SchemaType.INTEGER, description: "Page number (default 1)" },
        limit: { type: SchemaType.INTEGER, description: "Items per page (default 20)" },
        category: { type: SchemaType.STRING, description: "Filter by category ID" },
        type: { type: SchemaType.STRING, description: "Filter by Amol type" },
        search: { type: SchemaType.STRING, description: "Search term for title/description" },
        status: { type: SchemaType.STRING, description: "Filter by status" }
      }
    }
  },
  {
    name: "getAmol",
    description: "Get details of a specific Amol by ID.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        id: { type: SchemaType.STRING, description: "The ID of the Amol" }
      },
      required: ["id"]
    }
  },
  {
    name: "createAmol",
    description: "Create a new Amol.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        title: { type: SchemaType.STRING, description: "Title of the Amol" },
        description: { type: SchemaType.STRING, description: "Description of the Amol" },
        amolType: { type: SchemaType.STRING, description: "Type of Amol (e.g., 'one_time')" },
        targetCount: { type: SchemaType.INTEGER, description: "Target count for the Amol" },
        rewardPoints: { type: SchemaType.INTEGER, description: "Reward points" },
        isActive: { type: SchemaType.BOOLEAN, description: "Whether the Amol is active" },
        canGroup: { type: SchemaType.BOOLEAN, description: "Whether the Amol can be grouped" },
        categoryId: { type: SchemaType.STRING, description: "Category ID" }
      },
      required: ["title"]
    }
  },
  {
    name: "updateAmol",
    description: "Update an existing Amol.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        id: { type: SchemaType.STRING, description: "The ID of the Amol to update" },
        title: { type: SchemaType.STRING },
        description: { type: SchemaType.STRING },
        targetCount: { type: SchemaType.INTEGER },
        rewardPoints: { type: SchemaType.INTEGER },
        isActive: { type: SchemaType.BOOLEAN }
      },
      required: ["id"]
    }
  },
  {
    name: "deleteAmol",
    description: "Delete an Amol.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        id: { type: SchemaType.STRING, description: "The ID of the Amol to delete" }
      },
      required: ["id"]
    }
  },

  // --- CATEGORY MANAGEMENT ---
  {
    name: "getAmolCategories",
    description: "Get all Amol categories.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        includeChildren: { type: SchemaType.BOOLEAN, description: "Whether to include subcategories" }
      }
    }
  },
  {
    name: "createAmolCategory",
    description: "Create a new Amol category.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        name: { type: SchemaType.STRING, description: "Name of the category" },
        description: { type: SchemaType.STRING, description: "Description" }
      },
      required: ["name"]
    }
  },

  // --- QURAN MANAGEMENT ---
  {
    name: "getJuzs",
    description: "Get all Juzs.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {}
    }
  },
  {
    name: "getSurahs",
    description: "Get all Surahs.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {}
    }
  },
  {
    name: "getAyahsBySurah",
    description: "Get Ayahs for a specific Surah.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        surahNumber: { type: SchemaType.INTEGER, description: "The number of the Surah" }
      },
      required: ["surahNumber"]
    }
  },
  {
    name: "setSurahMetadata",
    description: "Update metadata for a Surah.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        number: { type: SchemaType.INTEGER, description: "Surah number" },
        metadata: { type: SchemaType.OBJECT, description: "Metadata object" }
      },
      required: ["number", "metadata"]
    }
  },
  {
    name: "importSurahFromEdition",
    description: "Import a Surah from a specific edition.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        editionId: { type: SchemaType.STRING, description: "Edition ID" },
        number: { type: SchemaType.INTEGER, description: "Surah number" },
        totalPoints: { type: SchemaType.INTEGER },
        hadith: { type: SchemaType.STRING }
      },
      required: ["editionId", "number"]
    }
  }
];

module.exports = {
  amolAdminSystemPrompt,
  amolAdminTools
};
