const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const sourcePath = path.join(
  projectRoot,
  'node_modules',
  'maplibre-gl',
  'dist',
  'maplibre-gl-worker.mjs'
);
const targetDir = path.join(projectRoot, 'public');
const targetPath = path.join(targetDir, 'maplibre-gl-worker.js');

if (!fs.existsSync(sourcePath)) {
  console.warn('[copy-maplibre-worker] maplibre-gl worker not found at:', sourcePath);
  process.exit(0);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(sourcePath, targetPath);
console.log('[copy-maplibre-worker] Copied MapLibre worker to public/maplibre-gl-worker.js');
