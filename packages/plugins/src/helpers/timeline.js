// narrowed from @semantic-ui/utils measureTimeline: throw-safe DevTools timeline measures, closed by
// the function it returns (drops immediate `to`, named `from` and raw non-devtools branches)
import { isFunction } from 'nav-router/internal/utils';

const composeDetail = (detail) => {
  const value = isFunction(detail) ? detail() : detail;
  if (!value) {
    return undefined;
  }
  const { tooltipText, ...structure } = value;
  return {
    devtools: {
      dataType: 'track-entry',
      ...structure,
      ...(tooltipText ? { tooltipText } : {}),
    },
  };
};

export const measureTimeline = (name) => {
  let start;
  try {
    start = performance.now();
  }
  catch {
    return () => {};
  }
  let closed = false;
  return ({ detail } = {}) => {
    if (closed) {
      return;
    }
    closed = true;
    try {
      performance.measure(name, {
        start,
        end: performance.now(),
        detail: composeDetail(detail),
      });
    }
    catch {
      // no performance runtime, or a throwing detail builder — never propagate
    }
  };
};
