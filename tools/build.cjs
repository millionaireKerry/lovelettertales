// Publish only customer-facing assets. The offline gift helper stays in the repository.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
// CONTEXT is a Netlify build variable. Only production builds get a marker,
// bound to the same read-only SITE_ID at function runtime. Never embed keys.
const productionSite = process.env.CONTEXT === 'production' && process.env.NETLIFY === 'true'
  && process.env.BRANCH === 'main' && process.env.SITE_ID ? process.env.SITE_ID : null;
fs.writeFileSync(path.join(root, 'server', 'deployment.mjs'),
  '// tools/build.cjs embeds only the production site ID in the server bundle.\n' +
  'export const productionSite = ' + JSON.stringify(productionSite) + ';\n');
const output = path.join(root, 'dist');
fs.mkdirSync(output, { recursive: true });
const files = fs.readdirSync(root).filter(name => /\.(html|css|js)$/.test(name) && name !== 'gift-admin.html');
files.push('robots.txt', 'sitemap.xml', 'ads.txt', '_redirects');
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(output, file));
fs.cpSync(path.join(root, 'images'), path.join(output, 'images'), { recursive: true });
console.log(`Built ${files.length} public files and images into dist.`);
