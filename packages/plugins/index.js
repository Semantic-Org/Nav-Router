// the helpers of three plugins, for an import that leaves out the plugin's name. each installs its own plugin
// when it is first called, and importing one installs none, so node, a dev server and a build agree
export { confirmLeave } from './src/helpers/confirm-leave.js';
export { preload } from './src/helpers/preload.js';
export { sitemap } from './src/helpers/sitemap.js';
