const fs = require('fs');
const path = require('path');

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
    fs.readdirSync(src).forEach((childItemName) => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else {
    const dir = path.dirname(dest);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function main() {
  const projectRoot = path.resolve(__dirname, '..');

  // Copy Monaco
  const monacoSrc = path.join(projectRoot, 'node_modules', 'monaco-editor', 'min');
  const monacoDest = path.join(projectRoot, 'src', 'renderer', 'vendor', 'monaco', 'min');

  if (!fs.existsSync(monacoSrc)) {
    console.error('Monaco source not found at', monacoSrc);
    process.exit(1);
  }

  console.log(`Copying Monaco from ${monacoSrc} to ${monacoDest} ...`);
  copyRecursiveSync(monacoSrc, monacoDest);
  console.log('Monaco copy complete');

  // Copy mermaid browser bundle
  const mermaidSrc = path.join(projectRoot, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js');
  const mermaidDest = path.join(projectRoot, 'src', 'renderer', 'vendor', 'mermaid', 'mermaid.min.js');

  if (fs.existsSync(mermaidSrc)) {
    const dir = path.dirname(mermaidDest);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(mermaidSrc, mermaidDest);
    console.log('Mermaid copy complete');
  } else {
    console.warn('Mermaid source not found at', mermaidSrc, '- skipping');
  }

  // Copy marked browser bundle
  const markedSrc = path.join(projectRoot, 'node_modules', 'marked', 'marked.min.js');
  const markedDest = path.join(projectRoot, 'src', 'renderer', 'vendor', 'marked', 'marked.min.js');

  if (fs.existsSync(markedSrc)) {
    const dir = path.dirname(markedDest);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(markedSrc, markedDest);
    console.log('Marked copy complete');
  } else {
    console.warn('Marked source not found at', markedSrc, '- skipping');
  }
}

if (require.main === module) main();
