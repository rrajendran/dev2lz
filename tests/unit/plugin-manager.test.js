const { PluginManager } = require("../../plugin-manager");

describe("PluginManager", () => {
  let pluginManager;

  beforeEach(() => {
    pluginManager = new PluginManager();
  });

  test("should initialize with empty tools", () => {
    expect(pluginManager.tools.size).toBe(0);
  });

  test("should register built-in plugins", () => {
    pluginManager.registerBuiltInPlugins();
    expect(pluginManager.tools.size).toBeGreaterThan(0);
  });

  test("should get all tools", () => {
    pluginManager.registerBuiltInPlugins();
    const tools = pluginManager.getAllTools();
    expect(Array.isArray(tools)).toBe(true);
    expect(tools.length).toBeGreaterThan(0);
    expect(tools[0]).toHaveProperty("id");
    expect(tools[0]).toHaveProperty("name");
    expect(tools[0]).toHaveProperty("category");
  });

  test("should run a converter tool", async () => {
    pluginManager.registerBuiltInPlugins();
    const result = await pluginManager.runTool("base64-encode", {
      text: "Hello World",
    });
    expect(result).toHaveProperty("encoded");
    expect(result.encoded).toBe("SGVsbG8gV29ybGQ=");
  });

  test("should throw error for non-existent tool", async () => {
    await expect(
      pluginManager.runTool("non-existent", {})
    ).rejects.toThrow("Tool not found");
  });
});
