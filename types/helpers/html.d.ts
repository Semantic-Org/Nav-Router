declare const IS_HTML: unique symbol;

/**
 * Markup that goes into the page as it stands: what `` html`...` `` and `html.unsafe()` answer with. It
 * reads as a string, and joined to one with `+` it's a plain string again, which the next `` html`...` `` escapes.
 *
 * @see {@link https://navrouter.dev/api/view/#html html}
 */
export interface Html extends String {
  readonly [IS_HTML]: true;
}

/**
 * Writes a view's markup, and escapes every value filled into it. Another `` html`...` `` goes in as
 * markup, alone or in a list that needs no `join('')`. `null`, `undefined`, `true` and `false` leave nothing.
 * Attributes need their quotes, and a link from user data its own check, since escaping doesn't stop `javascript:`.
 *
 * @param strings - The template's fixed markup parts
 * @param values - The values filled in between them, escaped unless already `Html`
 *
 * @example
 * ```ts
 * view: ({ data }) => html`
 *   <h1 title="${data.title}">${data.title}</h1>
 *   <ul>${data.members.map(({ name }) => html`<li>${name}</li>`)}</ul>
 * `
 * ```
 *
 * @see {@link https://navrouter.dev/api/view/#html html}
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): Html;

/** Methods on `html`, such as `html.unsafe()`. */
export namespace html {
  /**
   * Takes markup as it is, with nothing escaped. For markup you wrote or have cleaned.
   *
   * @param markup - The markup
   *
   * @example
   * ```ts
   * html`<article>${html.unsafe(DOMPurify.sanitize(article.body))}</article>`
   * ```
   *
   * @see {@link https://navrouter.dev/api/view/#html html}
   */
  function unsafe(markup: string | null | undefined): Html;
}
