const fs = require('fs');
const path = require('path');

// Helper to copy directory recursively
function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// 1. Create/clean dist directory
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  fs.rmSync(distPath, { recursive: true, force: true });
}
fs.mkdirSync(distPath);

// 2. Copy static files & folders
const filesToCopy = [
  'index.html',
  'dashboard.html',
  'library.html',
  'profile.html',
  'swaps.html'
];

for (const file of filesToCopy) {
  const srcFile = path.join(__dirname, file);
  if (fs.existsSync(srcFile)) {
    fs.copyFileSync(srcFile, path.join(distPath, file));
  }
}

const dirsToCopy = ['css', 'js'];
for (const dir of dirsToCopy) {
  const srcDir = path.join(__dirname, dir);
  if (fs.existsSync(srcDir)) {
    copyDirSync(srcDir, path.join(distPath, dir));
  }
}

// 3. Inject environment variables into dist/js/supabase-config.js
const configPath = path.join(distPath, 'js', 'supabase-config.js');
if (fs.existsSync(configPath)) {
  let content = fs.readFileSync(configPath, 'utf8');

  // Replace placeholder values with build-time environment variables if provided
  if (process.env.SUPABASE_URL) {
    content = content.replace(/const SUPABASE_URL\s*=.*?;/, `const SUPABASE_URL  = '${process.env.SUPABASE_URL}';`);
  }
  if (process.env.SUPABASE_ANON_KEY) {
    content = content.replace(/const SUPABASE_ANON\s*=.*?;/, `const SUPABASE_ANON = '${process.env.SUPABASE_ANON_KEY}';`);
  }

  fs.writeFileSync(configPath, content);
  console.log('Successfully injected Supabase environment variables into build output.');

} else {
  console.warn('supabase-config.js not found in build path!');
}
