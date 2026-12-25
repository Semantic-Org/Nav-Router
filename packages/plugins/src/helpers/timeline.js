// narrowed from @semantic-ui/utils markTimeline and measureTimeline: throw-safe DevTools timeline
// marks and closer-form measures (drops immediate `to`, named `from` and raw non-devtools branches)
import { isFunction } from 'nav-router/internal/utils';

const composeDetail = (detail, dataType) => {
  const value = isFunction(detail) ? detail() : detail;
  if (!value) {
    return undefined;
  }
  const { tooltipText, ...structure } = value;
  return {
    devtools: {
      dataType,
      ...structure,
      ...(tooltipText ? { tooltipText } : {}),
    },
  };
};

export const markTimeline = (name, { detail } = {}) => {
  try {
    const composed = composeDetail(detail, 'marker');
    performance.mark(name, composed === undefined ? undefined : { detail: composed });
  }
  catch {
    // no performance runtime, or a throwing detail builder — never propagate
  }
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
        detail: composeDetail(detail, 'track-entry'),
      });
    }
    catch {
      // no performance runtime, or a throwing detail builder — never propagate
    }
  };
};
