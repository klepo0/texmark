'use strict';
// The browser build (dist/web.js) is what github.dev and vscode.dev run.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const pkg = require('../package.json');

test('the browser build bundles into one file that needs nothing from Node', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-web.js')], { stdio: 'ignore' });
  assert.strictEqual(pkg.browser, './dist/web.js');
  const web = fs.readFileSync(path.join(root, 'dist', 'web.js'), 'utf8');
  const needs = new Set([...web.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]));
  // child_process is only reached by Build PDF, which the browser build never runs.
  assert.deepStrictEqual([...needs].sort(), ['child_process', 'vscode']);
  assert.match(web, /TeXmark|toLatex|convert/);
});

test('Build PDF and View PDF are hidden where the extension runs in the browser, where there is no LaTeX', () => {
  const c = pkg.contributes;
  // They stay in the Command Palette, where they explain what they need.
  const menus = Object.entries(c.menus).filter(([k]) => k !== 'commandPalette').map(([, v]) => v);
  const all = [...menus.flat(), ...c.keybindings];
  for (const m of all) {
    if (m.command !== 'texmark.build' && m.command !== 'texmark.viewPdf') continue;
    assert.match(m.when, /texmark\.canBuild/, JSON.stringify(m));
    assert.doesNotMatch(m.when, /isWeb/, 'isWeb is also true in a browser Codespace, where building works');
  }
  assert.strictEqual(pkg.capabilities.virtualWorkspaces.supported, 'limited');
});

test('the extension says Build PDF needs the desktop in the browser build', () => {
  const ext = fs.readFileSync(path.join(root, 'extension.js'), 'utf8');
  assert.match(ext, /typeof TEXMARK_WEB !== 'undefined'/);
  assert.match(ext, /const canBuild = \(uri\) => !WEB && !!uri && uri\.scheme === 'file'/);
  assert.match(ext, /if \(!canBuild\(uri\)\) return opts\.onSave \? null : needsDesktop\(uri\)/);
  assert.match(ext, /setContext', 'texmark\.canBuild', !WEB/);
});
