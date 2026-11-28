# TeXmark for VS Code

Language support for [TeXmark](https://github.com/klepo0/texmark) (`.tmd`),
Markdown that's secretly LaTeX: write papers and notes without a preamble,
with Markdown shortcuts for the boilerplate and every LaTeX command still
working anywhere.

## Features

- **Syntax highlighting.** Headings, emphasis, lists, links, figures,
  footnotes, `::: theorem` blocks, `{#labels}`, `@references` and
  `[@citations]` in Markdown colours; maths, environments and commands in
  VS Code's LaTeX colours (the same grammar LaTeX Workshop uses).
- **Snippets.** `thm`, `lem`, `prop`, `cor`, `def`, `rem`, `ex`, `proof`,
  `eq` (numbered equation), `dm` (display maths), `align`, `cases`, `pmatrix`,
  `fig`, `fn` (footnote), `cite`, `front` (front matter), `newc`, `tikz`,
  `tikzcd` and more.
- **Completion.**
  - `@` suggests the labels in the file (`@thm:main`, `@eq:heat`), with
    their kind and title.
  - `[@` and `\cite{` suggest the keys of the `.bib` files named in the front
    matter (`bib: refs.bib`) or by `\bibliography{…}`, searchable by author,
    title and year.
  - `\` suggests the file's own macros (`\newcommand`, `\DeclareMathOperator`,
    `\def`, and those in `macros:` files) and common LaTeX commands, with
    maths commands first inside maths.
  - `\begin{` suggests environments and adds the matching `\end`; `:::`
    suggests theorem kinds; front-matter keys complete at the top.
- **Hover and go to definition** for `@labels`, citations and macros.
- **Outline, breadcrumbs and folding** by section and by `:::` block.
- **Reference checks.** `@thm:x` and `\ref{…}` to labels the file does not
  define, and citations missing from its `.bib` files, are underlined.
- **Convert to .tex.** Writes `paper.tex` next to `paper.tmd`: an ordinary
  LaTeX file with the standard preamble, ready for arXiv or a journal.
- **Build PDF** (Ctrl+Alt+B) with your own LaTeX through `latexmk`. LaTeX's
  errors and warnings appear on the right lines of the `.tmd` file. The PDF
  lands next to the `.tmd`; the generated `.tex` and auxiliary files stay in a
  `.texmark` folder. **View PDF** is Ctrl+Alt+V.
- **Live preview** through the
  [TeXglass](https://marketplace.visualstudio.com/items?itemName=klepo1.texglass)
  extension: rendered maths, numbered theorems, working references and its
  reading tools, with no LaTeX installation needed. TeXmark offers to install
  it the first time you open the preview.
- **Auto-closing maths.** `$` gives `$ $`, a second `$` gives `$$ $$`, `\(`
  gives `\( \)` and `\[` gives `\[ \]`. Typing the closer goes over it, and
  backspace in an empty pair removes both sides. Add your own pairs, such as
  `\left(` … `\right)`.
- **Ctrl+B** and **Ctrl+I** toggle `**bold**` and `*italic*`; with nothing
  selected, backspace between the marks removes both.

## LaTeX (.tex) files

Most of this works in ordinary LaTeX files too, with no TeXmark syntax
involved:

- **Completion**: labels in `\ref{`, `\cref{`, `\eqref{` (also those of the
  files the document `\input`s or `\include`s), `.bib` keys in `\cite{`
  (from `\bibliography{…}` or `\addbibresource{…}`), your macros and common
  commands after `\`, environments with their `\end` after `\begin{`.
- **Hover and go to definition** for labels, citations and macros.
- **Outline, breadcrumbs and folding** by `\section` and by theorem-like
  environments (including your own `\newtheorem`s).
- **Reference checks** in the main file (the one with `\documentclass`):
  `\ref{…}` to missing labels and `\cite{…}` keys missing from the `.bib`.
- **Auto-closing maths**, as in `.tmd` files.
- **Ctrl+B** and **Ctrl+I** toggle `\textbf{…}` and `\emph{…}`.
- **Build PDF** (Ctrl+Alt+B) runs `latexmk` on the file itself, with errors
  on its lines and the PDF next to it. In a chapter file, put
  `% !TEX root = main.tex` on the first line and Build PDF builds the main
  file. **View PDF** is Ctrl+Alt+V.

The TeXmark-only parts stay out of `.tex` files: no `@label` or `[@cite]`
completion, no `:::` blocks and none of the TeXmark snippets. The live preview
of `.tex` files comes from TeXglass, as for `.tmd`.

[LaTeX Workshop](https://marketplace.visualstudio.com/items?itemName=James-Yu.latex-workshop)
does all this for `.tex` files already, so by default TeXmark leaves `.tex`
files alone when LaTeX Workshop is installed. `texmark.tex.support` changes
that: `on` always, `off` never.

## Markdown (.md) files

TeXmark is Markdown with LaTeX inside, so a Markdown file written that way
gets the TeXmark help too: completion for LaTeX commands, your macros,
`@labels` and `[@citations]`, hovers and go to definition, reference checks,
auto-closing maths, Ctrl+B / Ctrl+I, and Convert to .tex and Build PDF
(`notes.md` gives `notes.tex` and `notes.pdf`). VS Code's own Markdown
colours, outline and preview stay as they are.

By default (`texmark.markdown.support`: `auto`) this is on only for Markdown
files that already use maths or TeXmark syntax: `$…$`, `$$`, `\[ \]`,
`:::` blocks, `{#labels}`, LaTeX commands such as `\ref` or `\begin`, or a
`bib:` or `macros:` in the front matter. A README that mentions `$5` is left
alone. Set it to `on` for every Markdown file or `off` for none.

## Settings

Every automatic feature can be turned off or adjusted.

| Setting | Default | |
| --- | --- | --- |
| `texmark.markdown.support` | `auto` | help with `.md` files: `auto` when they use maths or TeXmark syntax, or `on`, `off` |
| `texmark.tex.support` | `auto` | help with `.tex` files too; `auto` is on unless LaTeX Workshop is installed, or `on`, `off` |
| `texmark.autoClose.enabled` | `true` | close maths delimiters as you type |
| `texmark.autoClose.pairs` | `$`, `$$`, `\(`, `\[` | opener → closer; add your own or remove one |
| `texmark.completion.labels` | `true` | labels after `@` and in `\ref{…}` |
| `texmark.completion.citations` | `true` | `.bib` keys after `[@` and in `\cite{…}` |
| `texmark.completion.macros` | `true` | your macros after `\` |
| `texmark.completion.latexCommands` | `true` | common LaTeX commands after `\` |
| `texmark.completion.extraCommands` | `[]` | more commands: `"Hom"` or `{ "name": "norm", "snippet": "norm{${1}}" }` |
| `texmark.completion.environments` | `true` | environments in `\begin{…}` |
| `texmark.completion.environmentEnd` | `true` | add the matching `\end{…}` |
| `texmark.completion.blocks` | `true` | theorem kinds after `:::` |
| `texmark.completion.frontMatter` | `true` | front-matter keys |
| `texmark.completion.snippets` | `true` | the snippets |
| `texmark.completion.customSnippets` | `{}` | your snippets by name (VS Code format); a built-in name replaces it, `null` removes it |
| `texmark.hover.enabled` | `true` | hovers on labels, citations and macros |
| `texmark.lint.references` | `true` | underline references to missing labels |
| `texmark.lint.citations` | `true` | underline citations missing from the `.bib` |
| `texmark.shortcuts.bold` | `true` | Ctrl+B toggles bold (`\textbf` in `.tex`) |
| `texmark.shortcuts.italic` | `true` | Ctrl+I toggles italic (`\emph` in `.tex`; turn off to keep Ctrl+I for inline chat) |
| `texmark.build.tool` | `latexmk` | `engine` runs the engine, BibTeX, then the engine twice (no Perl needed) |
| `texmark.build.engine` | `pdflatex` | or `xelatex`, `lualatex` |
| `texmark.build.outDir` | `.texmark` | build folder, relative to the `.tmd` or `.tex` file |
| `texmark.build.copyPdfNextToSource` | `true` | put `paper.pdf` next to `paper.tmd` (or `paper.tex`) |
| `texmark.build.onSave` | `false` | build every time you save |
| `texmark.build.openPdf` | `false` | open the PDF after a build |
| `texmark.pdf.viewer` | `auto` | a VS Code tab when a PDF viewer extension is installed, else the system viewer |

Keyboard shortcuts can be changed in VS Code's Keyboard Shortcuts editor
(search for "TeXmark").

## In the browser (github.dev and vscode.dev)

TeXmark also runs in VS Code in the browser. On GitHub, press `.` in a
repository (or change `github.com` to `github.dev` in its address) to open it
in github.dev, then install TeXmark from the Extensions view as usual.
Everything except building works there: colours, snippets, completion
(including `.bib` keys), hovers, the outline, reference checks, Ctrl+B /
Ctrl+I, Convert to .tex (the `.tex` file shows up as a change to commit), and
the live preview through TeXglass, which runs in the browser too. The same
goes for `.tex` and `.md` files.

Build PDF runs LaTeX on your computer, so it is not in the menus there; from
the Command Palette it explains this and offers the preview or Convert to .tex
instead. View PDF still opens a PDF that is already next to the source file
(`paper.pdf` beside `paper.tmd`). In a GitHub Codespace, even one opened in
the browser, extensions run in the Codespace itself, so Build PDF works there
when LaTeX is installed.

## Requirements

Nothing for editing and the preview, on the desktop or in the browser. Build
PDF needs VS Code on the desktop and a TeX distribution
([TeX Live](https://tug.org/texlive/) or [MiKTeX](https://miktex.org/)).

## Development

`npm test` runs the unit tests (and checks the browser build);
`xvfb-run -a npm run test:vscode` runs the extension inside desktop VS Code;
`npm run test-web` opens it in VS Code for the browser on `../examples`.

## License

MIT
