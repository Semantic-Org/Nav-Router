// a live example: the playground engine builds and serves the files, its editor edits them, and the
// preview runs the app in a browser bar that follows the app's own navigations.
// one per [data-playground]; the files come in a json script beside it

import { tooltips } from '@codemirror/view';
import { isScriptFile, PlaygroundPreview, PlaygroundProject } from '@semantic-ui/playground';
import { createEditor, intelligence, templateLang } from '@semantic-ui/playground/editor';

import { IMPORT_MAP } from './playground-imports.js';
import { ui } from './strings.js';

// the editor in the site's code colors: the same tokens the code blocks and shiki use, so a live
// example reads like every other sample, in both themes
const EDITOR_THEME = `
  /* nested under .cm-editor, as next/docs' codemirror.css does: two classes deep, so it ties
     codemirror's base theme and wins by coming later */
  .cm-editor {
    height: 100%; background: var(--code-bg); color: var(--text);
    &.cm-focused { outline: none; }
    /* the padding sits on the scroller so the gutter and the code start on the same line */
    .cm-scroller {
      padding: 12px 0;
      font-family: var(--font-mono); font-size: var(--code-fs); line-height: var(--code-lh);
      font-variant-ligatures: none; font-feature-settings: 'liga' 0, 'calt' 0;
    }
    .cm-content { padding: 0; caret-color: var(--accent); }
    .cm-line { padding: 0 20px 0 12px; }
    .cm-gutters { background: var(--code-bg); color: var(--text-4); border-right: 1px solid var(--line); }
    .cm-lineNumbers .cm-gutterElement { padding: 0 10px 0 14px; min-width: 32px; }
    .cm-activeLine { background: color-mix(in oklab, var(--accent) 5%, transparent); }
    .cm-activeLineGutter { background: transparent; color: var(--text-2); }
    .cm-cursor, .cm-dropCursor { border-left: 2px solid var(--accent); }
    .cm-selectionBackground, &.cm-focused .cm-selectionBackground { background: color-mix(in oklab, var(--accent) 22%, transparent); }
    .cm-matchingBracket { background: var(--surface-3); outline: 1px solid var(--line-3); }
    .cm-foldPlaceholder { background: var(--surface-3); border: 0; color: var(--text-3); }
    .tok-keyword, .tok-operatorKeyword, .tok-controlKeyword, .tok-moduleKeyword { color: var(--c-coral); }
    .tok-string, .tok-string2, .tok-special.tok-string { color: var(--c-string); }
    .tok-comment, .tok-lineComment, .tok-blockComment { color: var(--c-comment); font-style: italic; }
    .tok-number, .tok-bool, .tok-null, .tok-atom { color: var(--c-blue); }
    .tok-propertyName, .tok-attributeName { color: var(--c-blue); }
    .tok-variableName.tok-definition, .tok-function, .tok-variableName2 { color: var(--c-violet); }
    .tok-typeName, .tok-className, .tok-tagName { color: var(--c-green); }
    .tok-punctuation, .tok-operator, .tok-bracket { color: var(--text-2); }

    /* find and replace (ctrl/cmd+f): the panel on the code header's surface, fields in the code's
       face, quiet buttons, the find and replace rows kept on lines of their own. scoped as
       codemirror scopes its own search styles, so these win by coming later */
    .cm-panels { background: var(--code-head); color: var(--text-2); }
    .cm-panels-top { border-bottom: 1px solid var(--line); }
    .cm-panel.cm-search {
      position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
      padding: 10px 44px 10px 12px; font: 400 var(--fs-xs)/var(--lh-xs) var(--font-sans);
    }
    .cm-panel.cm-search br { display: block; flex-basis: 100%; height: 0; content: ''; }
    .cm-panel.cm-search .cm-textfield {
      width: 220px; height: 28px; margin: 0; padding: 0 10px;
      border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--bg); color: var(--text);
      font: 400 var(--code-fs)/1 var(--font-mono);
    }
    .cm-panel.cm-search .cm-textfield:focus { outline: none; border-color: var(--accent); }
    .cm-panel.cm-search .cm-button {
      height: 28px; margin: 0; padding: 0 10px;
      border: 1px solid var(--line-2); border-radius: var(--r-2); background: var(--surface-2); background-image: none;
      color: var(--text-2); font: 500 var(--fs-xs)/1 var(--font-sans); cursor: pointer;
    }
    .cm-panel.cm-search .cm-button:hover { color: var(--text); background: var(--surface-3); }
    .cm-panel.cm-search label { display: inline-flex; align-items: center; gap: 6px; color: var(--text-3); font-size: var(--fs-xs); }
    .cm-panel.cm-search input[type=checkbox] { margin: 0; accent-color: var(--accent); }
    .cm-panel.cm-search button[name=close] {
      position: absolute; top: 10px; right: 10px; display: grid; place-items: center; width: 28px; height: 28px;
      border: 0; border-radius: var(--r-2); background: none; color: var(--text-3); font-size: 18px; line-height: 1; cursor: pointer;
    }
    .cm-panel.cm-search button[name=close]:hover { color: var(--text); background: var(--surface-3); }
    .cm-searchMatch { background: color-mix(in oklab, var(--accent) 22%, transparent); outline: 1px solid var(--accent-line); }
    .cm-searchMatch.cm-searchMatch-selected { background: color-mix(in oklab, var(--accent) 45%, transparent); }

    /* double .cm-tooltip specificity to beat CodeMirror's light and dark base themes */
    .cm-tooltip.cm-tooltip {
      z-index: 500;
      border: 1px solid var(--line-2);
      border-radius: var(--r-3);
      padding: 10px 12px;
      background: var(--bevel-soft), var(--surface-2);
      color: var(--text);
      font-family: var(--font-sans);
      font-size: var(--fs-2xs);
      line-height: 1.5;
      box-shadow: 0 16px 40px -12px oklch(0 0 0 / 0.72), 0 0 0 1px oklch(1 0 0 / 0.03);
    }
    .cm-tooltip.cm-tooltip-autocomplete {
      min-width: 280px;
      max-width: 440px;
      padding: 4px;
    }
    .cm-tooltip.cm-tooltip-autocomplete > ul {
      list-style: none;
      margin: 0;
      padding: 0;
      padding-inline-start: 0;
      /* 9 rows at 26px each so items never slice cleanly in half at the scroll edge */
      max-height: 234px;
      overflow-y: auto;
      scroll-padding-block: 4px;
      font-family: var(--font-mono);
    }
    .cm-tooltip.cm-tooltip-autocomplete > ul > li {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      margin: 0;
      padding: 3px 8px;
      border-radius: var(--r-2);
      font-family: var(--font-mono);
      font-size: var(--code-sm-fs);
      line-height: 20px;
      color: var(--text-2);
      cursor: pointer;
    }
    .cm-tooltip.cm-tooltip-autocomplete > ul > li:hover {
      background: var(--surface-3);
      color: var(--text);
    }
    .cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected="true"] {
      background: var(--accent-wash);
      box-shadow: inset 0 0 0 1px var(--accent-line);
      color: var(--text);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionMatchedText {
      text-decoration: none;
      color: var(--accent-strong);
      font-weight: 600;
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionLabel {
      flex-shrink: 0;
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionDetail {
      flex: 1 1 0;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      text-align: right;
      color: var(--text-3);
      font-size: var(--fs-3xs);
      font-style: normal;
      margin-left: auto;
      padding-left: 12px;
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon {
      box-sizing: border-box;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      padding: 0;
      margin: 0;
      border-radius: var(--r-1);
      font-size: 10px;
      font-weight: 600;
      font-style: normal;
      line-height: 1;
      opacity: 1;
      background: var(--surface-3);
      color: var(--text-3);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon::after { display: block; text-align: center; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-function {
      background: color-mix(in oklab, var(--c-violet) 16%, transparent); color: var(--c-violet);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-function::after { content: 'f'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-method {
      background: color-mix(in oklab, var(--c-violet) 16%, transparent); color: var(--c-violet);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-method::after { content: 'm'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-variable {
      background: color-mix(in oklab, var(--c-blue) 16%, transparent); color: var(--c-blue);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-variable::after { content: 'v'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-property {
      background: color-mix(in oklab, var(--c-blue) 16%, transparent); color: var(--c-blue);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-property::after { content: 'p'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-constant {
      background: color-mix(in oklab, var(--c-amber) 18%, transparent); color: var(--c-amber);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-constant::after { content: 'c'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-keyword {
      background: color-mix(in oklab, var(--c-coral) 16%, transparent); color: var(--c-coral);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-keyword::after { content: 'k'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-enum {
      background: color-mix(in oklab, var(--c-coral) 16%, transparent); color: var(--c-coral);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-enum::after { content: 'e'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-type,
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-class,
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-interface,
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-namespace {
      background: color-mix(in oklab, var(--c-green) 16%, transparent); color: var(--c-green);
    }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-type::after { content: 't'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-class::after { content: 'c'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-interface::after { content: 'i'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-namespace::after { content: 'n'; }
    .cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-text::after { content: 'a'; font-size: 10px; }

    .cm-tooltip.cm-completionInfo {
      max-width: 420px;
      padding: 10px 12px;
      white-space: normal;
    }
    .cm-tooltip.cm-completionInfo.cm-completionInfo-right { margin-left: 6px; }
    .cm-tooltip.cm-completionInfo.cm-completionInfo-left { margin-right: 6px; }

    /* codemirror gives a popup without enough room a height of its own. what's in it shrinks with it, the type
       first, and nothing runs out over the code */
    .cm-tooltip.cm-tooltip-hover,
    .cm-tooltip-hover > .cm-tooltip-section {
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .cm-tooltip.cm-tooltip-hover,
    .cm-tooltip.cm-completionInfo { overflow: auto; overscroll-behavior: contain; }

    /* somebody hovers a word for the sentence on it, so that and the link stand above the type */
    .cm-intelligence-hover,
    .cm-intelligence-info {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-height: 0;
    }
    .cm-intelligence-hover > *,
    .cm-intelligence-info > * { flex: none; }
    .cm-intelligence-hover > code,
    .cm-intelligence-info > code {
      order: 1;
      flex: 0 1 auto;
      min-height: 1lh;
      /* the half line says that there's more to scroll to */
      max-height: 8.5lh;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    .cm-intelligence-hover > code:not(:only-child),
    .cm-intelligence-info > code:not(:only-child) {
      max-height: calc(8.5lh + 9px);
      padding-top: 8px;
      border-top: 1px solid var(--line);
    }
    .cm-intelligence-hover > .cm-intelligence-docs,
    .cm-intelligence-info > .cm-intelligence-docs {
      max-height: 6.5lh;
      margin: 0;
      padding: 0;
      border: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      color: var(--text);
    }
    .cm-intelligence-hover > .cm-intelligence-links,
    .cm-intelligence-info > .cm-intelligence-links { margin: 0; padding: 0; border: 0; }

    .cm-intelligence-hover,
    .cm-intelligence-info,
    .cm-intelligence-signature {
      max-width: min(420px, calc(100vw - 72px));
      font-family: var(--font-sans);
      font-size: var(--fs-2xs);
      line-height: 1.5;
      color: var(--text-2);
    }
    .cm-intelligence-hover > code,
    .cm-intelligence-info > code,
    .cm-intelligence-signature > code {
      display: block;
      font-family: var(--font-mono);
      font-size: var(--code-sm-fs);
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--text);
    }
    .cm-intelligence-docs {
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px solid var(--line);
      font-size: var(--fs-2xs);
      line-height: 1.5;
      color: var(--text-2);
    }
    .cm-intelligence-docs p,
    .cm-intelligence-docs ul { margin: 0; font-size: inherit; line-height: inherit; }
    .cm-intelligence-docs p + p,
    .cm-intelligence-docs p + ul,
    .cm-intelligence-docs ul + p { margin-top: 6px; }
    .cm-intelligence-docs ul { padding-inline-start: 16px; }
    /* TypeScript keeps the leading hyphen on @param descriptions, which markdown parses as a one-item list */
    .cm-intelligence-docs ul:has(> li:only-child) { list-style: none; padding-inline-start: 0; }
    .cm-intelligence-docs li { margin: 0; font-size: inherit; line-height: inherit; color: inherit; }
    .cm-intelligence-docs li + li { margin-top: 3px; }
    .cm-intelligence-docs strong { color: var(--text); font-weight: 600; }
    /* reset prose inline-code pill metrics inside compact tooltips */
    .cm-intelligence-docs code {
      font-family: var(--font-mono);
      font-size: 0.92em;
      line-height: inherit;
      padding: 1px 4px;
      margin: 0;
      border-radius: var(--r-1);
      background: var(--surface-3);
      box-shadow: none;
      color: var(--text);
      white-space: normal;
    }
    .cm-intelligence-docs pre {
      margin: 6px 0 0;
      padding: 6px 8px;
      border: 1px solid var(--line);
      border-radius: var(--r-2);
      background: var(--code-bg);
      font-family: var(--font-mono);
      font-size: var(--fs-3xs);
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--text);
    }
    .cm-intelligence-docs a,
    .cm-intelligence-links a {
      color: var(--accent-strong);
      text-decoration: none;
    }
    .cm-intelligence-docs a:hover,
    .cm-intelligence-links a:hover { text-decoration: underline; text-underline-offset: 3px; }
    .cm-intelligence-shape {
      display: block;
      margin-top: 8px;
      padding: 6px 8px;
      border: 1px solid var(--line);
      border-radius: var(--r-2);
      background: var(--code-bg);
      max-height: 140px;
      overflow-y: auto;
      font-family: var(--font-mono);
      font-size: var(--fs-3xs);
      line-height: 1.5;
      white-space: pre-wrap;
      color: var(--text-2);
    }
    .cm-intelligence-links {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
      margin-top: 8px;
      padding-top: 7px;
      border-top: 1px solid var(--line);
      font-family: var(--font-sans);
      font-size: var(--fs-2xs);
      font-weight: 500;
    }
    .cm-intelligence-links a::after {
      content: '\\00a0\\2197';
      font-size: 0.9em;
      opacity: 0.72;
    }
    .cm-signature-activeParameter {
      color: var(--accent-strong);
      font-weight: 600;
    }
  }
  :root[data-theme='light'] .cm-editor .cm-tooltip.cm-tooltip {
    background: var(--bg);
    box-shadow: 0 12px 32px -12px oklch(0.3 0.03 265 / 0.28), 0 0 0 1px oklch(0.3 0.03 265 / 0.06);
  }
`;

const localePrefix = () => {
  const lang = document.documentElement.lang?.toLowerCase();
  return lang && lang !== 'en' ? `/${lang}` : '';
};

// popups stay on the example's card, and on the part of it that's on the screen
const popupSpace = (view) => {
  const card = view.dom.closest('.pg').getBoundingClientRect();
  const topbar = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0;
  return {
    top: Math.max(card.top, topbar) + 8,
    right: Math.min(card.right, innerWidth) - 8,
    bottom: Math.min(card.bottom, innerHeight) - 8,
    left: Math.max(card.left, 0) + 8,
  };
};

const resolveLink = (url) => url.replace(/^https:\/\/navrouter\.dev(?=\/)/, localePrefix());

// what a call takes, unless saying it would hide the code it's about: createRouter() is given every route, and its
// popup filled a third of the page at each key
const LONGEST_SIGNATURE = 400;
const getSignatures = async (project, file, offset) => {
  const help = await project.getSignatureHelp(file, offset);
  const { prefix = '', suffix = '', parameters = [] } = help?.signatures[help.selectedSignature] ?? {};
  const length = prefix.length + suffix.length + parameters.reduce((sum, { label }) => sum + label.length, 0);
  return length > LONGEST_SIGNATURE ? null : help;
};

// TypeScript takes a half-typed key for one of the app's own, and would offer `per` before `permission`
const getCompletions = async (project, file, offset) => {
  const { content } = project.getFile(file);
  const word = content.slice(0, offset).match(/[\w$]*$/)[0];
  const result = await project.getCompletions(file, offset);
  // a word the file has elsewhere is a name somebody means
  const isNew = word && content.match(/[\w$]+/g).filter((name) => name === word).length === 1;
  if (!isNew || !result?.entries.some(({ name }) => name !== word && name.startsWith(word))) {
    return result;
  }
  const detail = await project.getCompletionDetail(file, offset, word);
  return detail?.text === `(property) ${word}: any`
    ? { ...result, entries: result.entries.filter(({ name }) => name !== word) }
    : result;
};

// detects which UI integration an example imports so JSX runtime and SFC compilers match
const detectFramework = (files) => {
  const list = Array.isArray(files) ? files : Object.entries(files).map(([name, content]) => ({ name, content }));
  const source = list.map((f) => (typeof f.content === 'string' ? f.content : '')).join('\n');
  if (source.includes('@nav-router/preact')) { return 'preact'; }
  if (source.includes('@nav-router/solid')) { return 'solid'; }
  if (source.includes('@nav-router/vue') || list.some((f) => f.name.endsWith('.vue'))) { return 'vue'; }
  if (source.includes('@nav-router/svelte') || list.some((f) => f.name.endsWith('.svelte'))) { return 'svelte'; }
  if (source.includes('@nav-router/react')) { return 'react'; }
  return 'core';
};

// maps relative .jsx/.tsx/.vue/.svelte imports to the compiled .js filenames served by the worker
const importMapFor = (files) => {
  const names = Array.isArray(files) ? files.map((f) => f.name) : Object.keys(files);
  const mapped = [];
  for (const name of names) {
    if (/\.(tsx?|jsx)$/.test(name)) {
      mapped.push([`./${name}`, `./${name.replace(/\.(tsx?|jsx)$/, '.js')}`]);
    }
    else if (/\.(vue|svelte)$/.test(name)) {
      mapped.push([`./${name}`, `./${name}.js`]);
    }
  }
  return mapped.length
    ? { ...IMPORT_MAP, imports: { ...IMPORT_MAP.imports, ...Object.fromEntries(mapped) } }
    : IMPORT_MAP;
};

// lazy compiler cache so plain JS, React, and Preact examples download zero extra compiler bytes
const compilers = new Map();
const loadCompiler = (kind) => {
  if (!compilers.has(kind)) {
    compilers.set(kind, import(/* @vite-ignore */ `/libs/compilers/${kind}.js`));
  }
  return compilers.get(kind);
};

// pre-compiles Vue SFCs, Svelte 5 components, and Solid 2 JSX before handing JS modules to the worker,
// while keeping this.files as the authored source for editor tabs and TypeScript intelligence
class FrameworkPlaygroundProject extends PlaygroundProject {
  tsVersion = -1;

  async intelSession() {
    if (detectFramework(this.files) !== 'solid') {
      return this.sessionId;
    }
    const tsId = `${this.sessionId}:ts`;
    if (this.tsVersion !== this.buildCounter) {
      this.tsVersion = this.buildCounter;
      await this.worker.request('build', {
        sessionId: tsId,
        files: this.files,
        importMap: this.importMap,
        cdnBaseUrl: this.cdnBaseUrl,
      }, { timeout: 30000 });
    }
    return tsId;
  }

  async getCompletions(file, offset) {
    return this.worker.request('getCompletions', { sessionId: await this.intelSession(), file, offset });
  }

  async getCompletionDetail(file, offset, name) {
    return this.worker.request('getCompletionDetail', { sessionId: await this.intelSession(), file, offset, name });
  }

  async getSignatureHelp(file, offset) {
    return this.worker.request('getSignatureHelp', { sessionId: await this.intelSession(), file, offset });
  }

  async getHover(file, offset) {
    return this.worker.request('getHover', { sessionId: await this.intelSession(), file, offset });
  }

  async build() {
    this.buildCounter += 1;
    const sequence = this.buildCounter;
    this.emit('buildStart');
    try {
      const fw = detectFramework(this.files);
      this.jsxImportSource = fw === 'preact' ? 'preact' : 'react';
      this.importMap = importMapFor(this.files);

      let buildFiles = this.files;
      if (fw === 'vue') {
        const { compileVue } = await loadCompiler('vue');
        buildFiles = await Promise.all(this.files.map(async (file) =>
          file.name.endsWith('.vue')
            ? {
              name: `${file.name}.js`,
              content: await compileVue(file.name, file.content),
              contentType: 'application/javascript; charset=utf-8',
            }
            : file
        ));
      }
      else if (fw === 'svelte') {
        const { compile, compileModule } = await loadCompiler('svelte');
        buildFiles = this.files.map((file) => {
          if (file.name.endsWith('.svelte')) {
            const { js } = compile(file.content, { filename: file.name, generate: 'client', css: 'injected' });
            return { name: `${file.name}.js`, content: js.code, contentType: 'application/javascript; charset=utf-8' };
          }
          if (file.name.endsWith('.svelte.js')) {
            const { js } = compileModule(file.content, { filename: file.name, generate: 'client' });
            return { ...file, content: js.code };
          }
          return file;
        });
      }
      else if (fw === 'solid') {
        const { compileSolid } = await loadCompiler('solid');
        buildFiles = await Promise.all(this.files.map(async (file) =>
          /\.(tsx?|jsx)$/.test(file.name)
            ? {
              name: file.name.replace(/\.(tsx?|jsx)$/, '.js'),
              content: await compileSolid(file.name, file.content),
              contentType: 'application/javascript; charset=utf-8',
            }
            : file
        ));
      }

      if (sequence !== this.buildCounter) {
        return;
      }
      const result = await this.worker.request('build', {
        sessionId: this.sessionId,
        files: buildFiles,
        importMap: this.importMap,
        cdnBaseUrl: this.cdnBaseUrl,
        headHTML: this.headHTML,
        jsxImportSource: this.jsxImportSource,
        bridge: this.bridge,
      }, { timeout: 30000 });
      if (sequence !== this.buildCounter) {
        return;
      }
      this.diagnostics = result.diagnostics;
      await this.session.setFiles(result.files, { fallback: this.fallback });
      if (sequence !== this.buildCounter) {
        return;
      }
      if (!this.previewUrl) {
        this.previewUrl = this.session.baseUrl;
        this.emit('urlChanged', this.previewUrl);
      }
      this.emit('buildDone', result);
      return result;
    }
    catch (error) {
      if (sequence === this.buildCounter) {
        this.emit('buildError', error);
        console.error('[playground] build failed', error);
      }
    }
  }
}

export function mountPlayground(root) {
  const parsed = JSON.parse(root.querySelector('[data-pg-files]').textContent);
  const items = parsed.examples ?? [{ id: 'default', files: parsed.files, tabs: parsed.tabs }];
  let current = items.find((it) => it.id === root.dataset.initialPick) ?? items[0];
  const picks = root.previousElementSibling?.matches('[data-pg-picks]') ? root.previousElementSibling : null;
  const $ = (s) => root.querySelector(s);
  const status = $('[data-pg-status]');
  const pathEl = $('[data-pg-path]');
  const back = $('[data-pg-back]');
  const forward = $('[data-pg-forward]');
  const say = (text, error = false) => {
    status.textContent = text;
    status.classList.toggle('is-error', error);
  };

  // the frame is made here, not parsed with the page: the browser restores a parsed frame's last
  // url on reload and back/forward, which would be a dead session's deep path
  const frame = document.createElement('iframe');
  frame.className = 'pg-frame';
  frame.title = ui('playground.preview');
  $('[data-pg-frame]').replaceWith(frame);

  // the app owns its urls, so any path without a file serves index.html: reloads and deep links land
  // in the app, and its router takes it from there
  const project = new FrameworkPlaygroundProject({
    files: current.files,
    importMap: importMapFor(current.files),
    fallback: 'index.html',
  });
  root.project = project;

  let started = 0;
  project.on('buildStart', () => {
    started = performance.now();
    say(ui('playground.building'));
  });
  project.on('buildError', (error) => say(ui('playground.buildError', { message: error.message }), true));
  project.on('buildDone', () => say(ui('playground.built', { ms: Math.round(performance.now() - started) })));

  // the preview follows the app through the playground's bridge: where it is, whether it can go
  // back or forward, what it throws. it reloads in place after every build, on the same route
  const preview = new PlaygroundPreview({ project, frame, path: '/' });
  // the preview is light or dark with the site. in chromium and safari css in a frame can only ask the system, so
  // each document takes the site's theme before it's drawn, and the one on screen is told of a switch
  const site = document.documentElement;
  project.bridge +=
    '<script>document.documentElement.style.colorScheme = parent.document.documentElement.dataset.theme</script>';
  new MutationObserver(() => {
    preview.frame.contentDocument?.documentElement.style.setProperty('color-scheme', site.dataset.theme);
  }).observe(site, { attributeFilter: ['data-theme'] });
  preview.on('navigate', ({ path, canGoBack, canGoForward }) => {
    // the router's base is the session path, so it shows up encoded inside query values too (a
    // guard's returnTo); the bar shows the app's own urls
    const base = encodeURIComponent(new URL(project.previewUrl, location.origin).pathname.replace(/\/$/, ''));
    pathEl.textContent = path.split(base).join('');
    back.disabled = !canGoBack;
    forward.disabled = !canGoForward;
  });
  preview.on('error', ({ message }) => say(ui('playground.runtimeError', { message }), true));
  back.addEventListener('click', () => preview.back());
  forward.addEventListener('click', () => preview.forward());
  $('[data-pg-reload]').addEventListener('click', () => preview.reload());

  // the static copy of the first file stands in only until the editor is here
  root.querySelector('[data-pg-static]')?.remove();

  // the editor: one tab per file, edits rebuild the preview
  const tabs = $('[data-pg-tabs]');
  const editor = createEditor({
    parent: $('[data-pg-editor]'),
    // hidden setup lines don't leave a gap in the numbering
    lineNumbers: root.dataset.lineNumbers === 'off' ? false : 'continuous',
    theme: EDITOR_THEME,
    getFileExtensions: (fileName) => {
      if (/\.(vue|svelte)$/.test(fileName)) {
        return [templateLang];
      }
      if (!isScriptFile(fileName)) {
        return [];
      }
      return [
        tooltips({ tooltipSpace: popupSpace }),
        intelligence({
          fileName,
          completions: (file, offset) => getCompletions(project, file, offset),
          completionDetail: (file, offset, name) => project.getCompletionDetail(file, offset, name),
          signatures: (file, offset) => getSignatures(project, file, offset),
          hover: (file, offset) => project.getHover(file, offset),
          resolveLink,
        }),
      ];
    },
    onChange: (name, content) => {
      project.editFile(name, content);
    },
  });
  const open = (name) => {
    editor.openFile(name, project.getFile(name)?.content ?? current.files[name]);
    tabs.querySelectorAll('[role=tab]').forEach((t) => {
      const on = t.dataset.file === name;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
  };
  const renderTabs = () => {
    tabs.innerHTML = current.tabs.map((name) =>
      `<button class="code-tab" role="tab" type="button" data-file="${name}">${name}</button>`
    ).join('');
  };
  const syncPicks = () => {
    if (!picks) { return; }
    picks.querySelectorAll('[role=tab]').forEach((b) => {
      const on = b.dataset.pgPick === current.id;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
    });
    if (current.label) { root.setAttribute('aria-label', current.label); }
  };
  const selectExample = (id) => {
    const next = items.find((it) => it.id === id);
    if (!next || next === current) { return; }
    for (const file of project.files) {
      current.files[file.name] = file.content;
    }
    current = next;
    syncPicks();
    renderTabs();
    clearTimeout(preview.loadTimer);
    preview.path = '/';
    preview.live = false;
    preview.loading = false;
    preview.queued = false;
    pathEl.textContent = '/';
    back.disabled = true;
    forward.disabled = true;
    project.setFiles(current.files);
    editor.openFile('', '');
    open(current.tabs[0]);
  };
  tabs.addEventListener('click', (e) => {
    const t = e.target.closest('[data-file]');
    if (t) { open(t.dataset.file); }
  });
  // arrow keys move between files, as in any tablist
  const wireTabKeys = (bar, activate) => {
    bar.addEventListener('keydown', (e) => {
      const all = [...bar.querySelectorAll('[role=tab]')];
      const i = all.indexOf(document.activeElement);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (i < 0 || to === undefined) { return; }
      e.preventDefault();
      const t = all[(to + all.length) % all.length];
      activate(t);
      t.focus();
    });
  };
  wireTabKeys(tabs, (t) => open(t.dataset.file));
  if (picks) {
    picks.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pg-pick]');
      if (b) { selectExample(b.dataset.pgPick); }
    });
    wireTabKeys(picks, (b) => selectExample(b.dataset.pgPick));
  }
  syncPicks();
  renderTabs();
  open(current.tabs[0]);

  project.build();
}
