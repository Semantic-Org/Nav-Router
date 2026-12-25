import { isArray, isBoolean } from '../internal-helpers/utils.js';

// markup that is safe as it stands. a string in every other way, and joined to one it is a plain string again
class Html extends String {}

const toMarkup = (value) => {
  if (isArray(value)) {
    return value.map(toMarkup).join('');
  }
  if (value instanceof Html) {
    return value;
  }
  return value == null || isBoolean(value)
    ? ''
    : String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt()};`);
};

// markup for a view with no framework: html`<h1>${data.title}</h1>`. what is filled in is text, and only another
// html`` or html.unsafe() goes in as markup
export const html = /* @__PURE__ */ Object.assign(
  (strings, ...values) => new Html(String.raw({ raw: strings }, ...values.map(toMarkup))),
  { unsafe: (markup) => new Html(markup ?? '') },
);
