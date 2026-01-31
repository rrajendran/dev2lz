const pluginsMetadata = require('../plugins/plugins-metadata.json');

/**
 * Check if a tool is enabled in the metadata
 * @param {string} toolId - The tool ID to check
 * @returns {boolean} - True if enabled, false otherwise
 */
function isToolEnabled(toolId) {
  // Search for tool in all categories
  for (const category of Object.keys(pluginsMetadata)) {
    if (pluginsMetadata[category][toolId]) {
      return pluginsMetadata[category][toolId].enabled !== false;
    }
  }
  // Default to true if not found in metadata
  return true;
}

/**
 * Conditionally run a test only if the tool is enabled
 * @param {string} toolId - The tool ID
 * @param {string} description - Test description
 * @param {Function} fn - Test function
 */
function testIfEnabled(toolId, description, fn) {
  if (isToolEnabled(toolId)) {
    test(description, fn);
  } else {
    test.skip(description, fn);
  }
}

/**
 * Conditionally run a describe block only if the tool is enabled
 * @param {string} toolId - The tool ID
 * @param {string} description - Describe block description
 * @param {Function} fn - Describe block function
 */
function describeIfEnabled(toolId, description, fn) {
  if (isToolEnabled(toolId)) {
    describe(description, fn);
  } else {
    describe.skip(description, fn);
  }
}

module.exports = {
  isToolEnabled,
  testIfEnabled,
  describeIfEnabled,
  pluginsMetadata,
};
