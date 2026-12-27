import { createRouter, getRouter } from 'nav-router';

// where the browser was about to go because the router had left a click alone. it is stopped there, since the page
// it goes to would replace the one the test runs in
export let leftToBrowser = [];

const stopLeaving = (event) => {
  if (!event.defaultPrevented && !getRouter()?.pending && !event.destination.sameDocument) {
    leftToBrowser.push(event.destination.url);
    event.preventDefault();
  }
};

// changes the address before there is an app, and waits until the browser is done with it. how long that takes is up
// to the browser, and a router that starts meanwhile would hear of it
export const setAddress = (url, { history = 'replace' } = {}) => {
  navigation.addEventListener('navigate', (event) => event.intercept(), { once: true });
  return navigation.navigate(url, { history }).finished;
};

// starts an app at url, in an element of its own
export const openApp = async (url, options) => {
  await setAddress(url);
  document.body.innerHTML = '<div id="app"></div>';
  const router = createRouter({ mount: '#app', ...options });
  await router.start();
  navigation.addEventListener('navigate', stopLeaving);
  return router;
};

// a navigation still on its way lands first, so that it can't reach into the next test
export const closeApp = async () => {
  await navigation.transition?.finished.catch(() => {});
  navigation.removeEventListener('navigate', stopLeaving);
  getRouter()?.stop();
  leftToBrowser = [];
  document.body.innerHTML = '';
};

export const shown = () => document.querySelector('#app').textContent;
