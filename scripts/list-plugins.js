const path = require('path');
const fs = require('fs');

const pluginsDir = path.join(__dirname, '..', 'plugins');
const files = fs.readdirSync(pluginsDir).filter(f => f.endsWith('.js'));

const results = [];
files.forEach((file) => {
  const full = path.join(pluginsDir, file);
  try {
    const mod = require(full);
    Object.values(mod).forEach((tool) => {
      if (tool && tool.id && tool.category) {
        results.push({ id: tool.id, name: tool.name, category: tool.category });
      }
    });
  } catch (err) {
    console.error('Failed to load', full, err.message);
  }
});

console.log(JSON.stringify(results, null, 2));
