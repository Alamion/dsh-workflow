import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

// React and ReactDOM are host peers. Follow the canvas's bundled runtime dependencies.
const notices = new Map();
function visit(name) {
    if (name.startsWith('@types/') || notices.has(name)) return;
    const dir = `node_modules/${name}`;
    const pkg = JSON.parse(readFileSync(`${dir}/package.json`, 'utf8'));
    const file = readdirSync(dir).find((f) => /^license(\.md|\.txt)?$/i.test(f));
    if (!file) throw new Error(`Missing license for ${name}`);
    notices.set(name, `${name}@${pkg.version}\n${readFileSync(`${dir}/${file}`, 'utf8').trim()}`);
    for (const dep of Object.keys(pkg.dependencies ?? {})) visit(dep);
}
visit('@xyflow/react');
writeFileSync('lib/THIRD-PARTY-NOTICES.txt', [...notices.values()].join('\n\n') + '\n');
