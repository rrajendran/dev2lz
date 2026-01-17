const fs = require("fs");
const path = require("path");

console.log("Verifying build artifacts...");

const distPath = path.join(__dirname, "..", "dist");

if (!fs.existsSync(distPath)) {
  console.error("❌ Build directory not found!");
  process.exit(1);
}

const files = fs.readdirSync(distPath);

if (files.length === 0) {
  console.error("❌ No build artifacts found!");
  process.exit(1);
}

console.log("✅ Build artifacts verified:");
files.forEach((file) => {
  const filePath = path.join(distPath, file);
  const stats = fs.statSync(filePath);
  const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
  console.log(`  - ${file} (${sizeMB} MB)`);
});

console.log("\n✅ Build verification complete!");
