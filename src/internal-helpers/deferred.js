import { noop } from './utils.js';

// a promise with its resolve and reject. Promise.withResolvers() is newer than the oldest supported browser
export const createDeferred = () => {
  const deferred = {};
  deferred.promise = new Promise((resolve, reject) => {
    Object.assign(deferred, { resolve, reject });
  });
  // with nothing waiting on it, a rejection isnt an uncaught error
  deferred.promise.catch(noop);
  return deferred;
};
