const said = new Set();
export const warnOnce = (message) => {
  if (!said.has(message)) {
    said.add(message);
    console.warn(`[nav-router] ${message}`);
  }
};
