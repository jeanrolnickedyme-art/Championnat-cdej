// Exécuté après "next build" : insère la liste de tous les fichiers du site dans out/sw.js.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const out = path.join(__dirname, 'out');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(out).map(f => path.relative(out, f).split(path.sep).join('/'))
  .filter(f => f !== 'sw.js' && !f.endsWith('.map') && !f.startsWith('404')).sort();
const h = crypto.createHash('sha1');
files.forEach(f => { h.update(f); h.update(fs.readFileSync(path.join(out, f))); });
const urls = ['./', ...files.map(f => './' + f)];
const swPath = path.join(out, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8')
  .replace('__VERSION__', h.digest('hex').slice(0, 10))
  .replace('/*FILES*/', urls.map(u => JSON.stringify(u)).join(', '));
fs.writeFileSync(swPath, sw);
console.log('sw.js : ' + urls.length + ' fichiers mis en cache pour le mode hors ligne');
