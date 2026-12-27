// the docs' markdown conventions, so pages stay plain .md:
//
//   :::note[Title] … :::        callouts: note, tip, warning, danger (optional {for="solid"})
//   :::details[Title] … :::     a collapsible block (optional {open} and {for="solid"})
//   :::for[solid] … :::         prose/blocks shown only when that framework is selected
//   :::steps  1. … :::          a numbered sequence
//   :::entry  ### `fn()` :::    a reference entry (method or function)
//   :::truth  | table | :::     a table of answers; true/false cells are tinted
//   :kind[method]               the kind pill beside a symbol heading
//
//   ```js title="app.js"                       one block with a file name
//   ```js for="core vue" label="routes.js"     consecutive fences become one block of variants
//   ```js signature                            a signature, no chrome
//   ```params / ```returns                     yaml, rendered as parameter rows
//
// everything becomes mdast nodes carrying hName/hProperties, except the svg icons and the yaml
// blocks, which are raw html built here from escaped text.

import { parse as parseYaml } from 'yaml';

import { dropdownInnerHtml, frameworkOptions } from '../dropdown.js';
import { FALLBACK, FRAMEWORKS } from '../frameworks.js';
import { localePath, LOCALES } from '../locales.js';
import { esc, inline } from './inline.js';
import { parseMeta } from './shiki-meta.js';

const ICONS = {
  note:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  tip:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/></svg>',
  warning:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.2 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01"/></svg>',
  danger:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>',
};
const CALLOUTS = new Set(Object.keys(ICONS));

const el = (tag, props, children = []) => ({ type: `docs-${tag}`, data: { hName: tag, hProperties: props }, children });
const html = (value) => ({ type: 'html', value });

/* ---------- parameters ---------- */

function paramRow(p) {
  const flag = p.required ? '<span class="param-flag">required</span>' : '';
  const def = p.default !== undefined
    ? `<span class="param-default">default <code>${esc(p.default)}</code></span>`
    : '';
  const nested = p.options?.length
    ? `<details><summary>${p.options.length} options</summary><div class="params">${
      p.options.map(paramRow).join('')
    }</div></details>`
    : '';
  return `<div class="param"><div class="param-head"><span class="param-name">${esc(p.name)}</span>`
    + `<span class="param-type">${esc(p.type ?? '')}</span>${flag}${def}</div>`
    + `${p.description ? `<p>${inline(p.description)}</p>` : ''}${nested}</div>`;
}

const paramsBlock = (yaml) => html(`<div class="params">${(parseYaml(yaml) ?? []).map(paramRow).join('')}</div>`);
const returnsBlock = (yaml) => {
  const r = parseYaml(yaml) ?? {};
  return html(
    `<div class="returns"><span class="param-type">${esc(r.type ?? '')}</span>${
      r.description ? `<p>${inline(r.description)}</p>` : ''
    }</div>`,
  );
};

/* ---------- code ---------- */

const copyButton = () => el('button', { className: ['copy'], type: 'button', dataCopy: '' });

// one fence, optionally titled
function codeBlock(node) {
  const meta = parseMeta(node.meta ?? '');
  if (meta.signature) { return node; }
  const head = meta.title
    ? [
      el('div', { className: ['code-head'] }, [
        el('span', { className: ['code-file'] }, [{ type: 'text', value: meta.title }]),
        copyButton(),
      ]),
    ]
    : [];
  return el('div', { className: ['code'] }, [...head, node]);
}

const LEADING_FILE_LINE_RE =
  /^(?:\/\/|<!--)\s*([\w./-]+\.(?:[cm]?[jt]sx?|vue|svelte|html|css|json))\s*(?:-->)?[ \t]*\r?\n/;
const LEADING_FILE_NOTE_RE = /^(\/\/\s*)([\w./-]+\.(?:[cm]?[jt]sx?|vue|svelte|html|css|json))\s+[—-]\s+(?=\S)/;

function extractVariantFile(node) {
  const meta = parseMeta(node.meta ?? '');
  let commentFile = null;
  const lineMatch = node.value.match(LEADING_FILE_LINE_RE);
  if (lineMatch) {
    commentFile = lineMatch[1];
    node.value = node.value.slice(lineMatch[0].length);
    if (/\{[\d,-]+\}/.test(node.meta ?? '')) {
      node.meta = node.meta.replace(
        /\{([\d,-]+)\}/g,
        (_, spec) => `{${spec.replace(/\d+/g, (n) => Math.max(1, Number(n) - 1))}}`,
      );
    }
  }
  else {
    const noteMatch = node.value.match(LEADING_FILE_NOTE_RE);
    if (noteMatch) {
      commentFile = noteMatch[2];
      node.value = `${noteMatch[1]}${node.value.slice(noteMatch[0].length)}`;
    }
  }
  const file = meta.title || (meta.label?.includes('.') ? meta.label : commentFile) || '';
  if (file && !meta.file) {
    node.meta = `${node.meta} file="${file.replace(/"/g, '')}"`;
  }
  return { file, forIds: (meta.for ?? '').split(/\s+/).filter(Boolean) };
}

// consecutive variant fences share one block: active filename on the left, fallback note, compact
// framework dropdown and copy button on the right, and a .swap so the block keeps its largest size
function variantsBlock(nodes, id) {
  const infos = nodes.map((node) => ({ node, ...extractVariantFile(node) }));
  const pickFor = (fw) => {
    for (const candidate of [fw, ...(FALLBACK[fw] ?? []), 'core']) {
      const hit = infos.find((info) => info.forIds.includes(candidate));
      if (hit) { return hit; }
    }
    return infos[0];
  };
  const resolvedByNode = new Map(infos.map((info) => [info.node, []]));
  const fileByFw = [];
  for (const f of FRAMEWORKS) {
    const hit = pickFor(f.id);
    resolvedByNode.get(hit.node).push(f.id);
    fileByFw.push([f.id, hit.file]);
  }
  for (const [node, fws] of resolvedByNode) {
    if (fws.length) {
      node.meta = `${node.meta} resolved="${fws.join(' ')}"`;
    }
  }
  const hasAnyFile = fileByFw.some(([, f]) => f);
  const fileChildren = hasAnyFile
    ? fileByFw.map(([fw, f]) => el('span', { dataFw: fw }, f ? [{ type: 'text', value: f }] : []))
    : [];
  const pickerHtml = `<div class="code-fw dropdown dd-sm" data-framework-picker="sm">${
    dropdownInnerHtml({ id, options: frameworkOptions('sm'), label: 'Framework', size: 'sm', ssr: true })
  }</div>`;
  return el('div', { className: ['code'], dataVariants: '' }, [
    el('div', { className: ['code-head'] }, [
      el('span', { className: hasAnyFile ? ['code-file', 'swap'] : ['code-file'], dataVariantFile: '' }, fileChildren),
      el('span', { className: ['code-note'], dataVariantNote: '' }),
      html(pickerHtml),
      copyButton(),
    ]),
    el('div', { className: ['swap'] }, nodes),
  ]);
}

const isVariant = (n) => n?.type === 'code' && /\bfor="/.test(n.meta ?? '');

function transformChildren(parent, nextVariantId) {
  if (!parent.children) { return; }
  const out = [];
  for (let i = 0; i < parent.children.length; i++) {
    const node = parent.children[i];
    if (isVariant(node)) {
      const group = [node];
      while (isVariant(parent.children[i + 1])) { group.push(parent.children[++i]); }
      out.push(variantsBlock(group, nextVariantId()));
      continue;
    }
    if (node.type === 'code') {
      if (node.lang === 'params') { out.push(paramsBlock(node.value)); }
      else if (node.lang === 'returns') { out.push(returnsBlock(node.value)); }
      else { out.push(codeBlock(node)); }
      continue;
    }
    out.push(transformNode(node, nextVariantId));
  }
  parent.children = out;
}

/* ---------- directives ---------- */

function transformNode(node, nextVariantId) {
  if (node.type === 'containerDirective') {
    const label = node.children[0]?.data?.directiveLabel ? node.children.shift() : null;
    const fw = node.attributes?.for;
    const fwProp = fw ? { dataFwSlot: fw } : {};
    transformChildren(node, nextVariantId);
    if (node.name === 'for') {
      const slot = fw ?? (label ? label.children.map((c) => c.value ?? '').join('').trim() : '');
      return el('div', { className: ['fw-slot'], dataFwSlot: slot }, node.children);
    }
    if (CALLOUTS.has(node.name)) {
      if (label) { label.data = { hName: 'p', hProperties: { className: ['callout-title'] } }; }
      return el('div', { className: ['callout'], dataKind: node.name, ...fwProp }, [
        html(ICONS[node.name]),
        el('div', {}, label ? [label, ...node.children] : node.children),
      ]);
    }
    if (node.name === 'details') {
      if (label) { label.data = { hName: 'summary' }; }
      const open = node.attributes?.open !== undefined;
      return el('details', { className: ['details'], open, ...fwProp }, [
        ...(label ? [label] : []),
        el('div', { className: ['details-body'] }, node.children),
      ]);
    }
    if (node.name === 'steps') {
      const list = node.children.find((c) => c.type === 'list');
      if (list) { list.data = { hProperties: { className: ['steps'], ...fwProp } }; }
      return list ?? el('div', { ...fwProp }, node.children);
    }
    if (node.name === 'entry') { return el('section', { className: ['entry'], ...fwProp }, node.children); }
    if (node.name === 'truth') { return el('div', { className: ['truth'], ...fwProp }, node.children); }
    return el('div', { className: [node.name], ...fwProp }, node.children);
  }
  if (node.type === 'textDirective' && node.name === 'kind') {
    // the pill's text lives in an attribute, so headings collect only the symbol for the toc
    const kind = node.children.map((c) => c.value ?? '').join('');
    return el('span', { className: ['kind'], dataKind: kind });
  }
  // a heading ending in a kind pill: the space before the pill would end up in its id ('navigate-')
  if (node.type === 'heading') {
    transformChildren(node, nextVariantId);
    const last = node.children.at(-1);
    const before = node.children.at(-2);
    if (last?.data?.hProperties?.className?.includes('kind') && before?.type === 'text') {
      before.value = before.value.trimEnd();
    }
    if (before?.value === '') { node.children.splice(-2, 1); }
    return node;
  }
  // any other ":word" was prose (og:image, 10:30), not a directive: give it back as text
  if (node.type === 'textDirective' || node.type === 'leafDirective') {
    const text = node.children.map((c) => c.value ?? '').join('');
    const value = `${node.type === 'leafDirective' ? '::' : ':'}${node.name}${text ? `[${text}]` : ''}`;
    return node.type === 'leafDirective'
      ? { type: 'paragraph', children: [{ type: 'text', value }] }
      : { type: 'text', value };
  }
  transformChildren(node, nextVariantId);
  return node;
}

// a translation links as english does (/guides/…); in its language those links take its prefix
function localizeLinks(node, code) {
  if (node.type === 'link') { node.url = localePath(node.url, code); }
  node.children?.forEach((child) => localizeLinks(child, code));
}

export function remarkDocs() {
  return (tree, file) => {
    let variantSeq = 0;
    transformChildren(tree, () => `code-fw-${++variantSeq}`);
    const folder = file.path?.match(/content\/translations\/([^/]+)\//)?.[1];
    const locale = LOCALES.find((l) => l.path === folder);
    if (locale) { localizeLinks(tree, locale.code); }
  };
}
