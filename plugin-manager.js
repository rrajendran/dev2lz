const path = require("path");
const converters = require("./plugins/converters.js");
const formatters = require("./plugins/formatters.js");
const generators = require("./plugins/generators.js");
const stringTools = require("./plugins/string-tools.js");
const categoriesMapping = require("./plugins/plugins-categories.json");

// Export canonical category IDs and display mapping for UI consumption
const canonicalCategories = Array.isArray(categoriesMapping.categories)
  ? categoriesMapping.categories
  : Object.keys(categoriesMapping || {});

const categoryDisplay = categoriesMapping.display || {};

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
  }

  registerTool(tool) {
    this.tools.set(tool.id, tool);
  }

  getAllTools() {
    return Array.from(this.tools.values()).map((tool) => ({
      id: tool.id,
      name: tool.name,
      category: tool.category,
      description: tool.description,
      inputs: tool.inputs,
      outputs: tool.outputs,
    }));
  }

  async runTool(toolId, input) {
    const tool = this.tools.get(toolId);
    if (!tool) {
      throw new Error(`Tool not found: ${toolId}`);
    }

    try {
      return await tool.run(input);
    } catch (error) {
      throw new Error(`Tool execution failed: ${error}`);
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
};
