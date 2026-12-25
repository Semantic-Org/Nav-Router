// await import() splits the polyfill into a lazy chunk so runtimes with native Navigation API never download it
if (!globalThis.navigation) {
  await import('./sync.js');
}
