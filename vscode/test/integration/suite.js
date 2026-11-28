// Runs inside VS Code (see run.js): the extension against a copy of examples/heat.tmd.
const vscode = require('vscode');
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const WS = process.env.TEXMARK_TEST_WS;
async function check(name, fn) {
  try { await fn(); results.push('PASS ' + name); } catch (e) { results.push('FAIL ' + name + ': ' + (e && e.stack || e)); }
}
exports.run = async function () {
  // Activated at startup (onStartupFinished), so Explorer menus that need texmark.canBuild work before a .tmd opens.
  for (let i = 0; i < 50 && !vscode.extensions.getExtension('klepo1.texmark').isActive; i++) await sleep(100);
  await check('active before any .tmd or .tex is opened', () => assert.ok(vscode.extensions.getExtension('klepo1.texmark').isActive));
  const file = path.join(WS, 'heat.tmd');
  const doc = await vscode.workspace.openTextDocument(file);
  let ed = await vscode.window.showTextDocument(doc);
  await sleep(1500);
  const text = doc.getText();
  const pos = (needle, extra = 0) => doc.positionAt(text.indexOf(needle) + extra);
  await check('language id', () => assert.strictEqual(doc.languageId, 'texmark'));
  await check('extension active', () => assert.ok(vscode.extensions.getExtension('klepo1.texmark').isActive));
  const labels = async (p, trig) => (await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', doc.uri, p, trig)).items.map((i) => typeof i.label === 'string' ? i.label : i.label.label);
  await check('@ completes labels', async () => {
    const ls = await labels(pos('@eq:heat by', 1), '@');
    for (const k of ['thm:main', 'eq:heat', 'sec:intro', 'eq:rate']) assert.ok(ls.includes(k), k + ' in ' + ls.slice(0, 20));
  });
  await check('[@ completes bib keys', async () => {
    const ls = await labels(pos('@evans2010', 1), '@');
    assert.ok(ls.includes('evans2010'), ls.slice(0, 30).join(','));
  });
  await check('backslash completes own macros and LaTeX', async () => {
    const ls = await labels(pos('\\R$', 1), '\\');
    for (const k of ['\\R', '\\vol', '\\frac', '\\alpha']) assert.ok(ls.includes(k), k);
  });
  await check('snippets present', async () => {
    const ls = await labels(new vscode.Position(doc.lineCount - 1, 0));
    assert.ok(ls.includes('thm'), 'thm snippet: ' + ls.length);
  });
  await check('::: and \\begin{ complete kinds and environments', async () => {
    const line = doc.lineCount - 1;
    await ed.edit((e) => e.insert(new vscode.Position(line, 0), '::: le\n\\begin{al\n'));
    const kinds = await labels(new vscode.Position(line, 6), ':');
    assert.ok(kinds.includes('lemma'), kinds.join(','));
    const envs = await labels(new vscode.Position(line + 1, 9), '{');
    assert.ok(envs.includes('align'), envs.join(','));
    await ed.edit((e) => e.delete(new vscode.Range(line, 0, line + 2, 0)));
  });
  await check('\\begin{ after the \\begin completion: no second environment, no snippets', async () => {
    const line = doc.lineCount - 1;
    // What the \begin completion leaves after typing "al" in its placeholder.
    await ed.edit((e) => e.insert(new vscode.Position(line, 0), '\\begin{al}\n\t\n\\end{al}\n'));
    const list = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', doc.uri, new vscode.Position(line, 9), '{');
    const name = (i) => (typeof i.label === 'string' ? i.label : i.label.label);
    const align = list.items.find((i) => name(i) === 'align' && i.kind === vscode.CompletionItemKind.Module);
    assert.ok(align, 'align offered');
    const ins = typeof align.insertText === 'string' ? align.insertText : align.insertText.value;
    assert.strictEqual(ins, 'align');
    assert.ok(!list.items.some((i) => i.kind === vscode.CompletionItemKind.Snippet), 'no snippets inside \\begin{');
    await ed.edit((e) => e.delete(new vscode.Range(line, 0, line + 3, 0)));
    // A fresh \begin{ with nothing after it still gets its \end.
    await ed.edit((e) => e.insert(new vscode.Position(line, 0), '\\begin{al\n'));
    const l2 = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', doc.uri, new vscode.Position(line, 9), '{');
    const a2 = l2.items.find((i) => name(i) === 'align' && i.kind === vscode.CompletionItemKind.Module);
    assert.match(a2.insertText.value, /\\end\{align\}/);
    await ed.edit((e) => e.delete(new vscode.Range(line, 0, line + 1, 0)));
  });
  await check('auto-closing pairs, typing over them, backspace in an empty pair', async () => {
    const d = await vscode.workspace.openTextDocument({ language: 'texmark', content: '' });
    const e2 = await vscode.window.showTextDocument(d);
    await sleep(500);
    const cases = {
      '$': '$|$', '$$': '$$|$$', '$x$ y': '$x$ y|', '$$x$$ y': '$$x$$ y|',
      '\\(': '\\(|\\)', '\\(x\\) y': '\\(x\\) y|', '\\[': '\\[|\\]', '\\[a\\alpha': '\\[a\\alpha|\\]',
      'a $⌫': 'a |', '$$⌫': '|', '\\(⌫': '|', 'B': '**|**', 'B⌫': '|', 'Bx**y': '**x**y|', 'I⌫': '|', 'Ix*y': '*x*y|',
      '(a) [b]': '(a) [b]|',
    };
    const got = [];
    for (const [keys, want] of Object.entries(cases)) {
      await e2.edit((b) => b.delete(new vscode.Range(0, 0, d.lineCount, 0)));
      await sleep(50);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === '⌫') await vscode.commands.executeCommand('deleteLeft');
        else if (i === 0 && k === 'B' && keys !== '(a) [b]') await vscode.commands.executeCommand('texmark.toggleBold');
        else if (i === 0 && k === 'I') await vscode.commands.executeCommand('texmark.toggleItalic');
        else await vscode.commands.executeCommand('type', { text: k });
        await sleep(60);
      }
      const off = d.offsetAt(e2.selection.active), t = d.getText();
      const res = t.slice(0, off) + '|' + t.slice(off);
      if (res !== want) got.push(JSON.stringify(keys) + ' gave ' + JSON.stringify(res) + ', want ' + JSON.stringify(want));
    }
    ed = await vscode.window.showTextDocument(doc);
    assert.deepStrictEqual(got, []);
  });
  await check('settings switch features off and add custom ones', async () => {
    const c = vscode.workspace.getConfiguration('texmark');
    const T = vscode.ConfigurationTarget.Global;
    await c.update('completion.citations', false, T);
    await c.update('completion.extraCommands', [{ name: 'norm', snippet: 'norm{${1}}' }], T);
    await c.update('completion.customSnippets', { Theorem: null, Mine: { prefix: 'mine', body: 'my snippet' } }, T);
    try {
      const cite = await labels(pos('@evans2010', 1), '@');
      assert.ok(!cite.includes('evans2010'), 'citations off');
      const cmds = await labels(pos('\\R$', 1), '\\');
      assert.ok(cmds.includes('\\norm'), 'extra command');
      const line = doc.lineCount - 1;
      const sn = await labels(new vscode.Position(line, 0));
      assert.ok(sn.includes('mine') && !sn.includes('thm'), 'custom snippets: ' + sn.filter((x) => /^(mine|thm)$/.test(x)));
    } finally {
      for (const k of ['completion.citations', 'completion.extraCommands', 'completion.customSnippets']) await c.update(k, undefined, T);
    }
  });
  await check('hover on @thm:main', async () => {
    const hs = await vscode.commands.executeCommand('vscode.executeHoverProvider', doc.uri, pos('@thm:main', 3));
    const md = hs.map((h) => h.contents.map((c) => c.value || c).join('\n')).join('\n');
    assert.match(md, /Theorem/);
  });
  await check('hover on citation', async () => {
    const hs = await vscode.commands.executeCommand('vscode.executeHoverProvider', doc.uri, pos('@evans2010', 3));
    const md = hs.map((h) => h.contents.map((c) => c.value || c).join('\n')).join('\n');
    assert.match(md, /Evans/);
  });
  await check('go to definition of @eq:heat', async () => {
    const ds = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', doc.uri, pos('@eq:heat', 3));
    const line = (ds[0].range || ds[0].targetRange).start.line;
    assert.strictEqual(line, doc.positionAt(text.indexOf('{#eq:heat}')).line);
  });
  await check('outline', async () => {
    const ss = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', doc.uri);
    const names = ss.map((s) => s.name);
    assert.deepStrictEqual(names, ['Introduction', 'A picture']);
    assert.deepStrictEqual(ss[0].children.map((s) => s.name), ['Theorem (Convergence)', 'Proof', 'Remark']);
  });
  await check('folding', async () => {
    const fs_ = await vscode.commands.executeCommand('vscode.executeFoldingRangeProvider', doc.uri);
    assert.ok(fs_.length >= 4, String(fs_.length));
  });
  await check('missing reference warned', async () => {
    await ed.edit((e) => e.insert(new vscode.Position(doc.lineCount - 1, 0), 'See @thm:nope and [@nokey].\n'));
    await sleep(1200);
    const ds = vscode.languages.getDiagnostics(doc.uri).map((d) => d.message);
    assert.ok(ds.some((m) => /thm:nope/.test(m)), ds.join('|'));
    assert.ok(ds.some((m) => /nokey/.test(m)), ds.join('|'));
    assert.ok(!ds.some((m) => /thm:main|evans/.test(m)), ds.join('|'));
    await vscode.commands.executeCommand('undo');
  });
  await check('toggle bold', async () => {
    const line = doc.lineCount - 1;
    await ed.edit((e) => e.insert(new vscode.Position(line, 0), 'word\n'));
    ed.selection = new vscode.Selection(line, 0, line, 4);
    await vscode.commands.executeCommand('texmark.toggleBold');
    assert.strictEqual(doc.lineAt(line).text, '**word**');
    ed.selection = new vscode.Selection(line, 2, line, 6);
    await vscode.commands.executeCommand('texmark.toggleBold');
    assert.strictEqual(doc.lineAt(line).text, 'word');
    await vscode.commands.executeCommand('texmark.toggleItalic');
    assert.strictEqual(doc.lineAt(line).text, '*word*');
    await ed.edit((e) => e.delete(doc.lineAt(line).rangeIncludingLineBreak));
  });
  await check('convert to .tex', async () => {
    const tex = path.join(WS, 'heat.tex');
    try { fs.unlinkSync(tex); } catch {}
    await doc.save();
    const p = vscode.commands.executeCommand('texmark.convertToTex', doc.uri);
    for (let i = 0; i < 20 && !fs.existsSync(tex); i++) await sleep(200);
    assert.ok(fs.existsSync(tex));
    assert.match(fs.readFileSync(tex, 'utf8'), /\\begin\{theorem\}\[Convergence\]\\label\{thm:main\}/);
  });
  // ---- ordinary LaTeX files (texmark.tex.support "auto"; LaTeX Workshop is not installed here)
  const tdoc = await vscode.workspace.openTextDocument(path.join(WS, 'main.tex'));
  const ted = await vscode.window.showTextDocument(tdoc);
  await sleep(1200);
  const ttext = tdoc.getText();
  const tpos = (needle, extra = 0) => tdoc.positionAt(ttext.indexOf(needle) + extra);
  const tlabels = async (p, trig) => (await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', tdoc.uri, p, trig)).items.map((i) => typeof i.label === 'string' ? i.label : i.label.label);
  await check('.tex: language id latex', () => assert.strictEqual(tdoc.languageId, 'latex'));
  await check('.tex: \\cref{ completes labels, also from \\input files', async () => {
    const ls = await tlabels(tpos('\\cref{thm:main}', 6), '{');
    for (const k of ['thm:main', 'sec:intro', 'lem:energy', 'sec:est']) assert.ok(ls.includes(k), k + ' in ' + ls.join(','));
  });
  await check('.tex: \\cite{ completes bib keys', async () => {
    const ls = await tlabels(tpos('\\cite{evans2010}', 6), '{');
    assert.ok(ls.includes('evans2010'), ls.join(','));
  });
  await check('.tex: macros, no TeXmark snippets, @ is plain', async () => {
    const ls = await tlabels(tpos('\\R$', 1), '\\');
    assert.ok(ls.includes('\\R') && ls.includes('\\frac'), 'macros');
    const sn = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', tdoc.uri, new vscode.Position(tdoc.lineCount - 1, 0));
    assert.ok(!sn.items.some((i) => i.kind === vscode.CompletionItemKind.Snippet && (i.label.label || i.label) === 'thm'), 'no snippets');
    await ted.edit((e) => e.insert(new vscode.Position(tdoc.lineCount - 1, 0), 'mail @\n'));
    const at = await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', tdoc.uri, new vscode.Position(tdoc.lineCount - 2, 6), '@');
    assert.ok(!at.items.some((i) => (i.label.label || i.label) === 'thm:main'), '@ gives no labels');
    await vscode.commands.executeCommand('undo');
  });
  await check('.tex: hover and go to definition across files', async () => {
    const hs = await vscode.commands.executeCommand('vscode.executeHoverProvider', tdoc.uri, tpos('\\cref{thm:main}', 8));
    assert.match(hs.map((h) => h.contents.map((c) => c.value || c).join('\n')).join('\n'), /Theorem/);
    const ds = await vscode.commands.executeCommand('vscode.executeDefinitionProvider', tdoc.uri, tpos('\\cite{evans2010}', 8));
    assert.match((ds[0].uri || ds[0].targetUri).path, /refs\.bib$/);
  });
  await check('.tex: outline', async () => {
    const ss = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', tdoc.uri);
    assert.deepStrictEqual(ss.map((s) => s.name), ['Introduction']);
    assert.deepStrictEqual(ss[0].children.map((s) => s.name), ['Theorem (Decay)']);
  });
  await check('.tex: missing \\ref and \\cite warned in the main file, not in a chapter', async () => {
    await ted.edit((e) => e.insert(new vscode.Position(tdoc.lineCount - 1, 0), 'See \\ref{thm:nope} and \\cite{nokey}.\n'));
    await sleep(1200);
    const ds = vscode.languages.getDiagnostics(tdoc.uri).map((d) => d.message);
    assert.ok(ds.some((m) => /thm:nope/.test(m)) && ds.some((m) => /nokey/.test(m)), ds.join('|'));
    assert.ok(!ds.some((m) => /thm:main|lem:energy|evans/.test(m)), ds.join('|'));
    await vscode.commands.executeCommand('undo');
    const ch = await vscode.workspace.openTextDocument(path.join(WS, 'chapter.tex'));
    await vscode.window.showTextDocument(ch);
    await sleep(1000);
    assert.deepStrictEqual(vscode.languages.getDiagnostics(ch.uri).filter((d) => d.source === 'TeXmark').map((d) => d.message), []);
    await vscode.window.showTextDocument(tdoc);
  });
  await check('.tex: a label added in an \\input file clears the warning in the main file', async () => {
    const med = await vscode.window.showTextDocument(tdoc);
    await med.edit((e) => e.insert(new vscode.Position(tdoc.lineCount - 1, 0), 'See \\ref{sec:new}.\n'));
    await sleep(1200);
    const has = () => vscode.languages.getDiagnostics(tdoc.uri).some((d) => /sec:new/.test(d.message));
    assert.ok(has(), 'warned first');
    const ch = await vscode.workspace.openTextDocument(path.join(WS, 'chapter.tex'));
    const ced = await vscode.window.showTextDocument(ch);
    await ced.edit((e) => e.insert(new vscode.Position(ch.lineCount - 1, 0), '\\section{New}\\label{sec:new}\n'));
    await sleep(1200);
    assert.ok(!has(), 'warning cleared');
    await vscode.commands.executeCommand('undo');
    await vscode.window.showTextDocument(tdoc);
    await vscode.commands.executeCommand('undo');
  });
  await check('.tex: Ctrl+B / Ctrl+I give \\textbf and \\emph, $ closes', async () => {
    const d = await vscode.workspace.openTextDocument({ language: 'latex', content: 'word\n' });
    const e2 = await vscode.window.showTextDocument(d);
    await sleep(400);
    e2.selection = new vscode.Selection(0, 0, 0, 4);
    await vscode.commands.executeCommand('texmark.toggleBold');
    assert.strictEqual(d.lineAt(0).text, '\\textbf{word}');
    e2.selection = new vscode.Selection(0, 8, 0, 12);
    await vscode.commands.executeCommand('texmark.toggleBold');
    assert.strictEqual(d.lineAt(0).text, 'word');
    await vscode.commands.executeCommand('texmark.toggleItalic');
    assert.strictEqual(d.lineAt(0).text, '\\emph{word}');
    e2.selection = new vscode.Selection(1, 0, 1, 0);
    await vscode.commands.executeCommand('type', { text: '$' });
    await sleep(150);
    assert.strictEqual(d.lineAt(1).text, '$$');
  });
  await check('.tex: texmark.tex.support "off" leaves .tex files alone', async () => {
    const c = vscode.workspace.getConfiguration('texmark');
    await c.update('tex.support', 'off', vscode.ConfigurationTarget.Global);
    try {
      await vscode.window.showTextDocument(tdoc);
      const ls = await tlabels(tpos('\\cref{thm:main}', 6), '{');
      assert.ok(!ls.includes('lem:energy'), ls.join(','));
    } finally {
      await c.update('tex.support', undefined, vscode.ConfigurationTarget.Global);
    }
  });
  // ---- Markdown (texmark.markdown.support "auto": only files that use maths or TeXmark syntax)
  const mdoc = await vscode.workspace.openTextDocument(path.join(WS, 'notes.md'));
  const med2 = await vscode.window.showTextDocument(mdoc);
  await sleep(800);
  const mtext = mdoc.getText();
  const items = async (d, p, trig) => (await vscode.commands.executeCommand('vscode.executeCompletionItemProvider', d.uri, p, trig)).items;
  const names = (its) => its.map((i) => (typeof i.label === 'string' ? i.label : i.label.label));
  await check('.md: language markdown, @ completes labels, \\ completes LaTeX', async () => {
    assert.strictEqual(mdoc.languageId, 'markdown');
    const ls = names(await items(mdoc, mdoc.positionAt(mtext.indexOf('@lem:toy') + 1), '@'));
    assert.ok(ls.includes('lem:toy') && ls.includes('sec:setting'), ls.join(','));
    const cs = names(await items(mdoc, mdoc.positionAt(mtext.indexOf('\\le') + 1), '\\'));
    assert.ok(cs.includes('\\frac'), 'LaTeX commands');
  });
  await check('.md: VS Code keeps the outline (no TeXmark block symbols)', async () => {
    const ss = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', mdoc.uri) || [];
    const all = [];
    const walk = (xs) => xs.forEach((x) => { all.push(x.name); walk(x.children || []); });
    walk(ss);
    assert.ok(!all.some((n) => /^Lemma/.test(n)), all.join(','));
  });
  await check('.md: reference checks and Convert to .tex', async () => {
    await med2.edit((e) => e.insert(new vscode.Position(mdoc.lineCount - 1, 0), 'And @lem:nope.\n'));
    await sleep(1200);
    assert.ok(vscode.languages.getDiagnostics(mdoc.uri).some((d) => /lem:nope/.test(d.message)), 'warned');
    await vscode.commands.executeCommand('undo');
    await mdoc.save();
    const out = path.join(WS, 'notes.tex');
    await vscode.commands.executeCommand('texmark.convertToTex', mdoc.uri);
    for (let i = 0; i < 20 && !fs.existsSync(out); i++) await sleep(200);
    assert.match(fs.readFileSync(out, 'utf8'), /\\begin\{lemma\}\[Toy bound\]\\label\{lem:toy\}/);
  });
  await check('.md: a README with prices is left alone, until texmark.markdown.support is "on"', async () => {
    const rdoc = await vscode.workspace.openTextDocument(path.join(WS, 'readme.md'));
    const red = await vscode.window.showTextDocument(rdoc);
    await sleep(600);
    const at = new vscode.Position(rdoc.lineCount - 1, 0);
    await red.edit((e) => e.insert(at, '\\\n'));
    const before = (await items(rdoc, new vscode.Position(rdoc.lineCount - 2, 1), '\\')).filter((i) => (i.label.label || i.label) === '\\frac');
    assert.strictEqual(before.length, 0, 'no LaTeX completion in a plain README');
    await vscode.commands.executeCommand('undo');
    red.selection = new vscode.Selection(rdoc.lineCount - 1, 0, rdoc.lineCount - 1, 0);
    await vscode.commands.executeCommand('type', { text: '$' });
    await sleep(200);
    assert.strictEqual(rdoc.lineAt(rdoc.lineCount - 1).text, '$', 'no auto-close');
    await vscode.commands.executeCommand('undo');
    const c = vscode.workspace.getConfiguration('texmark');
    await c.update('markdown.support', 'on', vscode.ConfigurationTarget.Global);
    try {
      await red.edit((e) => e.insert(new vscode.Position(rdoc.lineCount - 1, 0), '\\\n'));
      const after = names(await items(rdoc, new vscode.Position(rdoc.lineCount - 2, 1), '\\'));
      assert.ok(after.includes('\\frac'), 'LaTeX completion when on');
      await vscode.commands.executeCommand('undo');
    } finally {
      await c.update('markdown.support', undefined, vscode.ConfigurationTarget.Global);
    }
  });
  const hasTeX = require('child_process').spawnSync('latexmk', ['-v']).status === 0;
  if (hasTeX) {
    await check('build PDF', async () => {
      const pdf = await vscode.commands.executeCommand('texmark.build', doc.uri);
      assert.ok(pdf && fs.existsSync(pdf.fsPath), 'pdf ' + (pdf && pdf.fsPath));
      assert.ok(fs.existsSync(path.join(WS, 'heat.pdf')));
    });
    await check('build errors land on .tmd lines', async () => {
      const bad = path.join(WS, 'bad.tmd');
      fs.writeFileSync(bad, '# Intro\n\nOne line.\n\nThen $\\undefinedmacro x$ here.\n');
      const d2 = await vscode.workspace.openTextDocument(bad);
      await vscode.window.showTextDocument(d2);
      await vscode.commands.executeCommand('texmark.build', d2.uri);
      const ds = vscode.languages.getDiagnostics(d2.uri).filter((d) => d.source === 'LaTeX');
      assert.ok(ds.length, 'no diagnostics');
      assert.strictEqual(ds[0].range.start.line, 4, ds.map((d) => d.range.start.line + ':' + d.message).join('|'));
      assert.match(ds[0].message, /undefinedmacro/);
    });
    await check('.tex: build PDF from a chapter builds its !TEX root', async () => {
      const pdf = await vscode.commands.executeCommand('texmark.build', vscode.Uri.file(path.join(WS, 'chapter.tex')));
      assert.ok(pdf && /main\.pdf$/.test(pdf.fsPath), 'pdf ' + (pdf && pdf.fsPath));
      assert.ok(fs.existsSync(path.join(WS, 'main.pdf')));
    });
  } else results.push('SKIP build (no latexmk)');
  fs.writeFileSync(path.join(WS, 'results.txt'), results.join('\n') + '\n');
};
