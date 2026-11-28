#!/usr/bin/env node
/* Bundle the extension for VS Code in the browser (github.dev, vscode.dev)
 * into dist/web.js: one file with the converter inside, Node's path module
 * swapped for path-browserify, and TEXMARK_WEB set so Build PDF (which runs
 * the reader's LaTeX) says it needs the desktop instead of trying. */
'use strict';
const path = require('path');
const esbuild = require('esbuild');

const root = path.join(__dirname, '..');
require('./copy-converter.js');

esbuild
  .build({
    entryPoints: [path.join(root, 'extension.js')],
    outfile: path.join(root, 'dist', 'web.js'),
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2020',
    minify: process.argv.includes('--minify'),
    sourcemap: false,
    // child_process is only reached by Build PDF on the desktop.
    external: ['vscode', 'child_process'],
    alias: { path: 'path-browserify' },
    define: { TEXMARK_WEB: 'true' },
    logLevel: 'info',
  })
  .catch(() => process.exit(1));
