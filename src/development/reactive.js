// nav-router/reactive's development entry: the same router plus its warnings
import './advice.js';

import { each, isEqualData, isObject } from '../internal-helpers/utils.js';
import { ReactiveRouter } from '../reactive-router.js';
import { Router } from '../router.js';
import { warnOnce } from './warn-once.js';

export * from '../reactive-router.js';

const { createViewData } = ReactiveRouter.prototype;

const copyOf = (value) => {
  try {
    return structuredClone(value);
  }
  catch {
    return undefined;
  }
};

// a page isnt told of data that is equal to what it holds. where an app edited that object by hand and the server then
// says the same, the page goes on showing what was there before the edit. each object is copied as it loads, and a load
// that leaves it asleep compares the two
ReactiveRouter.prototype.createViewData = function(initialValue) {
  const viewData = createViewData.call(this, initialValue);
  if (this.config.dataChanged !== Router.defaults.dataChanged) {
    return viewData;
  }
  const held = new Map();
  const hold = (value, key) => {
    held.set(key, { value, copy: isObject(value) ? copyOf(value) : undefined });
  };
  each(initialValue, hold);
  const write = (values, loadedRoutes = []) => {
    each(values, (value, key) => {
      const hasKey = ({ data }) => Object.hasOwn(data, key);
      const { value: before, copy } = held.get(key) ?? {};
      if (!isEqualData(before, value, loadedRoutes.some(hasKey))) {
        hold(value, key);
      }
      else if (copy && !Object.is(before, value) && !isEqualData(before, copy)) {
        const { route } = [...this.page.activeRoutes, ...loadedRoutes].findLast(hasKey);
        warnOnce(
          `route '${
            route.name ?? route.path ?? 'root'
          }': \`data.${key}\` was edited in place, and \`data()\` then returned the same values, so the page still shows what was there before the edit. Copy it before you edit it, as in \`structuredClone(data.${key})\``,
        );
      }
    });
    viewData.write(values, loadedRoutes);
  };
  return { ...viewData, write };
};
