// Combines data/products/*.json into data/products-all.json so shoppers download one file instead of 25.
// Runs on every publish. If a file can't be read it is left out, and the site loads that file on its own.
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data', 'products');
const all = {};
for (const file of fs.readdirSync(DIR).filter(f => f.endsWith('.json'))) {
    try {
        all[file.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'));
    } catch (e) {
        console.warn(`Skipped ${file}: ${e.message}`);
    }
}
fs.writeFileSync(path.join(DIR, '..', 'products-all.json'), JSON.stringify(all));
console.log(`Generated products-all.json (${Object.keys(all).length} categories)`);
