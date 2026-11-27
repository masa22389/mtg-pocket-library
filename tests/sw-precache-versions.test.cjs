// The service worker precaches the very files the page asks for (same ?v=), not an older version of them.
const fs = require('node:fs'), assert = require('node:assert/strict'), path = require('node:path'), vm = require('node:vm');
const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const c = {};
vm.createContext(c);
vm.runInContext(['OFFLINE_PAGE', 'VERSION_QUERY', 'SHELL'].map(name => sw.match(new RegExp(`const ${name} = [^\\n]+`))[0].replace('const ', 'var ')).join('\n'), c);
const used = [...html.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g)].map(match => './' + match[1]);
assert.ok(used.length >= 6);
assert.deepEqual(used.filter(url => !c.SHELL.includes(url)), [], 'every versioned file the page loads is precached');
assert.equal(c.SHELL.filter(url => /\?v=/.test(url) && !used.includes(url) && url !== c.OFFLINE_PAGE).length, 0, 'no stale versions are precached');
console.log('PASS: the service worker precaches the files the page loads.');
