# Changelog

## Unreleased

- Works in VS Code in the browser (github.dev, vscode.dev): everything but
  Build PDF and View PDF, which need LaTeX on your computer and say so there.
- LaTeX (`.tex`) files get the editing help too: completion for labels
  (also from `\input` files), `\cite` keys, macros and environments, hovers,
  go to definition, the outline, reference checks in the main file,
  auto-closing maths, Ctrl+B / Ctrl+I as `\textbf` / `\emph`, and Build PDF
  with `latexmk` (a chapter with `% !TEX root = main.tex` builds the main
  file). New setting `texmark.tex.support`: `auto` (the default) leaves `.tex`
  files to LaTeX Workshop when it is installed.
- Markdown (`.md`) files that use maths or TeXmark syntax get the TeXmark
  help as well (completion, hovers, reference checks, auto-closing maths,
  Ctrl+B / Ctrl+I, Convert to .tex, Build PDF), next to VS Code's own Markdown
  features. New setting `texmark.markdown.support` (`auto`, `on`, `off`).
- The extension now also starts with the window, so Build PDF is in the
  Explorer menu before a `.tmd` file has been opened.
- Fixed: Markdown after the first `\[…\]` or `\(…\)` (headings, emphasis,
  lists, theorem blocks) was left as literal text in Convert to .tex and
  Build PDF.

## 0.1.1

- The converter handles richer author lists in the front matter: several
  institutes per author (`affiliation: [A, B]` or `- A` lines), institutes
  shared by co-authors (listed once, with authblk marks in article), `orcid`,
  `thanks` and `curraddr`, and `institute` / `address` in place of
  `affiliation`. Emails are no longer dropped in article.

## 0.1.0

First version: the TeXmark (.tmd) language with syntax highlighting,
snippets, completion for labels, citations, macros, environments, block kinds
and front-matter keys, hover and go to definition, outline and folding,
reference checks, Convert to .tex, Build PDF with latexmk (errors on the .tmd
lines), View PDF, a live preview through TeXglass, and Ctrl+B / Ctrl+I.
It also has auto-closing `$ $`, `$$ $$`, `\( \)` and `\[ \]` (with your own
pairs), backspace that removes both sides of an empty pair or `** **`, and a
setting for every automatic feature (`texmark.completion.*`,
`texmark.autoClose.*`, `texmark.hover.enabled`, `texmark.lint.*`,
`texmark.shortcuts.*`), with custom snippets and extra commands.
