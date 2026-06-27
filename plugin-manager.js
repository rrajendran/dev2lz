const path = require("path");
const converters = require("./plugins/converters.js");
const formatters = require("./plugins/formatters.js");
const generators = require("./plugins/generators.js");
const stringTools = require("./plugins/string-tools.js");
const diagrams = require("./plugins/diagrams.js");
const pluginsMetadata = require("./plugins/plugins-metadata.json");

// Export canonical category IDs based on metadata keys
const canonicalCategories = Object.keys(pluginsMetadata);

// Category display map derived from metadata (kept empty; UI formats category ids)
const categoryDisplay = {};

function getDisplayName(categoryId) {
  return categoryDisplay[categoryId] || categoryId;
}

class PluginManager {
  constructor() {
    this.tools = new Map();
  }

  registerBuiltInPlugins() {
    // Register converters
    Object.values(converters).forEach((tool) => {
      this.registerTool(tool);
    });

    // Register formatters
    Object.values(formatters).forEach((tool) => {
      this.registerTool(tool);
    });

    // Register generators
    Object.values(generators).forEach((tool) => {
      this.registerTool(tool);
    });

    // Register string tools
    Object.values(stringTools).forEach((tool) => {
      this.registerTool(tool);
    });

    // Register diagrams
    Object.values(diagrams).forEach((tool) => {
      this.registerTool(tool);
    });
  }

  registerTool(tool) {
    // Skip tools when their category is disabled
    if (!this.isCategoryEnabled(tool.category)) {
      return;
    }

    // Check if tool is enabled in metadata
    const metadata = this.getToolMetadata(tool.id);
    if (metadata && metadata.enabled === false) {
      return; // Skip disabled tools
    }

    this.tools.set(tool.id, tool);
  }

  getToolMetadata(toolId) {
    // Search for tool metadata in all categories
    for (const category of Object.keys(pluginsMetadata)) {
      const categoryEntry = pluginsMetadata[category];
      if (!categoryEntry || typeof categoryEntry !== "object") continue;
      if (categoryEntry[toolId]) {
        return categoryEntry[toolId];
      }
    }
    return null;
  }

  isCategoryEnabled(categoryId) {
    const categoryEntry = pluginsMetadata[categoryId];
    if (!categoryEntry || typeof categoryEntry !== "object") return true;
    return categoryEntry.enabled !== false;
  }

  getAllTools() {
    return Array.from(this.tools.values()).map((tool) => {
      const metadata = this.getToolMetadata(tool.id);
      const categoryEnabled = this.isCategoryEnabled(tool.category);
      return {
        id: tool.id,
        name: metadata?.name || tool.name,
        category: tool.category,
        short_description: metadata?.short_description || tool.description,
        description: metadata?.description || tool.description,
        inputs: tool.inputs,
        outputs: tool.outputs,
        mode: tool.mode,
        enabled: categoryEnabled && (metadata ? metadata.enabled !== false : true)
      };
    });
  }

  async runTool(toolId, input) {
    const tool = this.tools.get(toolId);
    if (!tool) {
      throw new Error(`Tool not found: ${toolId}`);
    }

    try {
      // Run validation if validate function exists
      let validatedInput = input;
      if (typeof tool.validate === 'function') {
        try {
          validatedInput = await tool.validate(input);
        } catch (validationError) {
          // Mark as validation error so main process can show notification
          const error = new Error(validationError.message || String(validationError));
          error.isValidationError = true;
          throw error;
        }
      }
      
      // Run the tool with validated input
      return await tool.run(validatedInput);
    } catch (error) {
      // Preserve validation error flag
      if (error.isValidationError) {
        throw error;
      }
      throw new Error(`Tool execution failed: ${error.message || error}`);
    }
  }

  // Return tools grouped by canonical categories (preserving order)
  getToolsByCategory() {
    const groups = {};
    // initialize with canonical categories in order
    canonicalCategories.forEach((c) => {
      groups[c] = [];
    });

    // Place tools into groups, defaulting to 'uncategorized' if missing
    this.getAllTools().forEach((tool) => {
      const key = tool.category || "uncategorized";
      if (!groups[key]) groups[key] = [];
      groups[key].push(tool);
    });

    return groups;
  }
}

module.exports = {
  PluginManager,
  canonicalCategories,
  categoryDisplay,
  getDisplayName,
  pluginsMetadata,
};
