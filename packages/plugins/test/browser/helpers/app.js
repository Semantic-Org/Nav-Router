import { createRouter, getRouter } from 'nav-router';

// changes the address before there is an app, and waits until the browser is done with it. how long that takes is up
// to the browser, and a router that starts meanwhile would hear of it
export const setAddress = (url) => {
  navigation.addEventListener('navigate', (event) => event.intercept(), { once: true });
  return navigation.navigate(url, { history: 'replace' }).finished;
};

// starts an app at url, in an element of its own
export const openApp = async (url, options) => {
  await setAddress(url);
  document.body.innerHTML = '<div id="app"></div>';
  const router = createRouter({ mount: '#app', ...options });
  await router.start();
  return router;
};

// a navigation still on its way lands first, so that it can't reach into the next test
export const closeApp = async () => {
  await navigation.transition?.finished.catch(() => {});
  getRouter()?.stop();
  document.body.innerHTML = '';
};

export const shown = () => document.querySelector('#app').textContent;
