import { defineConfig } from 'tsup';

/**
 * Host half is an ordinary ESM entry; the browser half is a classic script that
 * registers through the Host module loader, the contract every DSH client
 * bundle follows.
 */
const external = [/^@deepseek-ai\//, /^react($|\/)/, /^react-dom($|\/)/];

export default defineConfig([
    {
        entry: { index: 'src/host/index.ts' },
        format: ['esm'],
        outDir: 'lib',
        external,
        clean: true,
    },
    {
        entry: { client: 'src/client/index.ts' },
        format: ['cjs'],
        outDir: 'lib',
        external,
        clean: false,
        // A dependency is external by default; the board needs its canvas code
        // inside the one client bundle the Host loader evaluates.
        noExternal: ['@xyflow/react'],
        minify: true,
        // React (bundled inside React Flow's CommonJS interop) reads this flag.
        define: { 'process.env.NODE_ENV': '"production"' },
        outExtension: () => ({ js: '.js' }),
        banner: {
            js: 'window.__ModuleLoader__.load({id:"@alamion/dsh-workflow",factory:require=>{var module={exports:{}};var exports=module.exports;',
        },
        footer: { js: 'return module.exports;}});' },
    },
]);
