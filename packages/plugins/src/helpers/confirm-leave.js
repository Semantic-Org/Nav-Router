import { Navigator, Router } from 'nav-router';
import { each, inArray, isEqual, isFunction, isPromise, isString, noop, wait } from 'nav-router/internal/utils';

import { needRouter } from './need-router.js';

// holds dirty forms and in-flight edits on the page across link clicks, traverses and tab close.
// sync guards refuse inside navigate before intercept runs, async modals hold precommit or roll back
const nativeConfirm = globalThis.confirm;

const isSafari = () => /^Apple/.test(globalThis.navigator?.vendor);

// after a back or forward of safari's own, confirm() says no by itself and shows nothing, on an iphone with 27.3 until
// the page is loaded again. a test that answers it, or replaces it, is as quick, and means it
const isUnseen = (askedAt) =>
  isSafari() && performance.now() - askedAt < 100 && globalThis.confirm === nativeConfirm
  && !globalThis.navigator.webdriver && Boolean(globalThis.HTMLDialogElement?.prototype.showModal);

const confirmInBrowser = (message, context) => {
  if (!globalThis.confirm) {
    return false;
  }
  const askedAt = performance.now();
  const answer = globalThis.confirm(message);
  return !answer && isUnseen(askedAt) ? confirmInPage(message, context) : answer;
};

// the questions that stand in the page, each with the navigation it is about
const openDialogs = new Set();

const confirmInPage = (message, { event }) =>
  new Promise((resolve) => {
    // set from here the styles pass a strict policy, and they hold where an app resets every dialog and button
    const make = (tag, text, cssText) => {
      const element = Object.assign(globalThis.document.createElement(tag), { textContent: text });
      element.style.cssText = cssText;
      return element;
    };
    const dialog = make(
      'dialog',
      '',
      'margin:auto;max-width:20rem;padding:1.25rem;border:1px solid GrayText;border-radius:.75rem;text-align:end',
    );
    dialog.ariaLabel = message;
    dialog.append(make('p', message, 'margin:0 0 1rem;text-align:start;white-space:pre-line'));
    // confirm() speaks the user's language, and these two need none
    each([['✕', 'Cancel', ''], ['OK', 'OK', 'leave']], ([text, name, value]) => {
      const button = make(
        'button',
        text,
        'margin-inline-start:.5rem;padding:.6rem 1.2rem;border:1px solid GrayText;border-radius:.5rem;'
          + 'background:none;color:inherit;font:inherit',
      );
      button.type = 'button';
      button.ariaLabel = name;
      button.addEventListener('click', () => dialog.close(value));
      dialog.append(button);
    });
    const item = { dialog, event };
    // escape closes it without a value
    dialog.addEventListener('close', () => {
      openDialogs.delete(item);
      dialog.remove();
      resolve(dialog.returnValue === 'leave');
    });
    globalThis.document.body.append(dialog);
    dialog.showModal();
    openDialogs.add(item);
  });

const closeDialogs = (event) => {
  each([...openDialogs], (item) => {
    if (item.event !== event) {
      item.dialog.close();
    }
  });
};

const routerProto = Router.prototype;
const navProto = Navigator.prototype;

const stayKey = Symbol('nav-router/stay');
const answeredKey = Symbol('nav-router/answered');

// where somebody was on each page they left, by the key of its entry, and the entries whose own memory of it is gone:
// a browser notes the scroll as an entry is left, and there it was the page that stayed
const places = new Map();
const overwritten = new Set();

// takes a navigation's scroll out of the browser's hands without moving the page. safari does not restore it once
// somebody has scrolled or a question took its time, and it shows a picture of the next page through a swipe until it
// has, three seconds at most, which lies over any question
const takeScroll = async (event) => {
  // the entry is the next page's a task after the handler has begun
  await wait(0);
  const { history } = globalThis;
  const { scrollRestoration } = history;
  history.scrollRestoration = 'manual';
  try {
    event.scroll();
  }
  catch {
    // overtaken in the meantime
  }
  history.scrollRestoration = scrollRestoration;
};

// the entry the page on screen belongs to, while the address is already another's
const leftEntries = new WeakMap();

// firefox scrolls to the other page's place as a back lands, whatever is on screen
const keepPlace = ({ place: [x, y] }) => {
  if (globalThis.scrollX !== x || globalThis.scrollY !== y) {
    globalThis.scrollTo(x, y);
  }
};

// the entry the last navigation left from, and the routes and guards whose question was answered with a yes
const departures = new WeakMap();

// the field somebody is typing in, through any shadow root
const findFocused = () => {
  let focused = globalThis.document?.activeElement;
  while (focused?.shadowRoot?.activeElement) {
    focused = focused.shadowRoot.activeElement;
  }
  return focused;
};

// what a guard answered. a message asks the user, false refuses, and anything else lets go, so a
// guard that returns nothing when there is nothing to lose needs no else
const resolveDecision = (raw, context, onYes) => {
  if (isPromise(raw)) {
    return raw.then((value) => resolveDecision(value, context, onYes));
  }
  if (isString(raw) && raw.length > 0) {
    // the app's own prompt is held to more: only a yes lets go, so a dialog closed without an
    // answer, or a confirm that forgets to return, keeps the page and whatever is unsaved on it
    // loaded by a lazy page, the plugin comes after the router, which kept the app's prompt on its root route
    const { config, root } = context.router;
    const confirm = [config.confirm, root.confirm].find(isFunction) ?? confirmInBrowser;
    const answer = confirm(raw, context);
    const hear = (yes) => Boolean(yes && onYes());
    return isPromise(answer) ? answer.then(hear) : hear(answer);
  }
  return raw !== false;
};

// answered collects whose message somebody said yes to
const runChecks = (checks, context, answered, index = 0) => {
  for (let i = index; i < checks.length; i++) {
    const [asker, check] = checks[i];
    const decision = resolveDecision(check(), context, () => answered.add(asker));
    if (isPromise(decision)) {
      return decision.then((allowed) => (allowed ? runChecks(checks, context, answered, i + 1) : false));
    }
    if (!decision) {
      return false;
    }
  }
  return true;
};

let isInstalled = false;

// once, from the plugin's own path as it loads, or from the first confirmLeave()
export const install = () => {
  if (isInstalled) {
    return;
  }
  isInstalled = true;
  Router.defaults.confirm ??= confirmInBrowser;

  const { runGuards, beforeCommit, afterCommit, applyCascade, stop } = routerProto;
  const { onNavigate, deferNavigate } = navProto;

  routerProto.hasLeaveBlockers = function() {
    return Boolean(
      this.leaveGuards?.size
        || this.page?.activeRoutes?.some(({ route }) => route.canLeave !== undefined),
    );
  };

  routerProto.onBeforeUnload = function(event) {
    const context = { router: this, from: this.page, destination: null, navigationType: 'unload', event };
    const block = () => {
      event.preventDefault();
      event.returnValue = '';
      return true;
    };
    const blocks = (result) => (result === false || (isString(result) && result.length > 0)) && block();
    const check = (fn) => {
      try {
        const result = fn();
        if (isPromise(result)) {
          result.then(noop, (error) => {
            block();
            this.onError(error);
          });
          return false;
        }
        return blocks(result);
      }
      catch (error) {
        block();
        this.onError(error);
        return true;
      }
    };
    if (
      ![...(this.page?.activeRoutes ?? [])].reverse().some(({ route }) =>
        check(() => (isFunction(route.canLeave) ? route.canLeave({ ...context, route }) : route.canLeave))
      )
    ) {
      [...(this.leaveGuards ?? [])].some((guard) => check(() => guard(context)));
    }
  };

  // attached only while a blocker is live so idle pages stay eligible for bfcache
  routerProto.syncBeforeUnload = function() {
    if (!globalThis.window) {
      return;
    }
    const needed = this.hasLeaveBlockers();
    if (needed && !this.handleBeforeUnload) {
      this.handleBeforeUnload = (event) => this.onBeforeUnload(event);
      globalThis.window.addEventListener('beforeunload', this.handleBeforeUnload);
    }
    else if (!needed) {
      this.disarmBeforeUnload();
    }
  };

  routerProto.disarmBeforeUnload = function() {
    if (this.handleBeforeUnload && globalThis.window) {
      globalThis.window.removeEventListener('beforeunload', this.handleBeforeUnload);
      this.handleBeforeUnload = null;
    }
  };

  routerProto.confirmLeave = function(guard, { signal } = {}) {
    if (!isFunction(guard)) {
      throw new TypeError('Router.confirmLeave: expected a guard function');
    }
    this.leaveGuards ??= new Set();
    this.leaveGuards.add(guard);
    this.syncBeforeUnload();

    const dispose = () => {
      this.leaveGuards?.delete(guard);
      this.syncBeforeUnload();
    };
    signal?.addEventListener('abort', dispose, { once: true });
    return dispose;
  };

  // puts the address back to the page that stayed, where it is another's. a task later, so that the navigation it
  // follows is over
  routerProto.returnToPage = function() {
    if (!leftEntries.has(this)) {
      return;
    }
    const { key, url, focused } = leftEntries.get(this);
    this.clearTimers();
    // safari keeps a picture of what is on screen as an entry is left, and shows it at the next swipe there. so a dialog
    // that has just closed gets a few frames to go
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      const { navigator } = this;
      const info = { [stayKey]: this };
      // the platform's focus reset came with the navigation
      focused?.focus?.({ preventScroll: true });
      if (key !== navigator.entry?.key && navigator.entries.some((entry) => entry.key === key)) {
        navigator.traverseTo(key, { info });
      }
      else if (url && url !== globalThis.location?.href) {
        navigator.navigate(url, { history: 'replace', info });
      }
    }, isSafari() ? 50 : 0);
    this.timers.add(timer);
  };

  // the page they said yes to can send them on. nobody asks the same thing twice, and whoever hasn't asked still does
  navProto.deferNavigate = function(url, options) {
    return deferNavigate.call(this, url, {
      ...options,
      info: { [answeredKey]: departures.get(this.router)?.answered },
    });
  };

  navProto.onNavigate = function(event) {
    const router = this.router;
    if (leftEntries.has(router) && this.entry) {
      overwritten.add(this.entry.key);
    }
    // the page is still on screen with what was typed in it, so only the address moves. drawn again, it would be empty
    const stays = event?.info?.[stayKey];
    if (stays === router) {
      const entry = { url: event.destination.url };
      const left = leftEntries.get(router);
      leftEntries.delete(router);
      event.intercept({
        focusReset: 'manual',
        scroll: 'manual',
        handler: async () => {
          left && keepPlace(left);
          // safari 26.x says nothing of the move in private browsing (webkit 314976)
          if (router.current?.url !== router.match(entry.url)?.url) {
            router.entryChanged(entry, event);
          }
        },
      });
      return;
    }
    // whatever stands in the page was asked about a navigation that is over
    closeDialogs(event);
    // a leave the modal already approved comes back as a plain document load of the same url, the browser's alone
    if (router.leaveApproved && router.leaveApproved === event?.destination?.url) {
      router.leaveApproved = null;
      return;
    }
    // when it is another router's page that stayed, this one goes back with it
    if (stays || (event && this.isDownload(event))) {
      return onNavigate.call(this, event);
    }

    // an external link takes the whole document, so every route leaves, whatever its url would match
    const matched = this.isExternalLink(event) ? null : router.match(event.destination?.url);
    const { page } = router;
    if (
      event.hashChange && page?.route === matched?.route && isEqual(page?.params, matched?.params)
      && isEqual(page?.query, matched?.query)
    ) {
      return onNavigate.call(this, event);
    }

    const checks = [];
    const answered = new Set(event.info?.[answeredKey]);
    const context = {
      router,
      from: router.page,
      destination: matched ?? { url: event.destination?.url ?? null },
      navigationType: event.navigationType,
      event,
    };

    each([...(router.page?.activeRoutes ?? [])].reverse(), ({ route }) => {
      if (route.canLeave === undefined || answered.has(route)) {
        return;
      }
      const changes = matched && router.getChanges(route, router.page, matched);
      const leaving = !changes || !inArray(route, matched.routes) || changes.params || changes.query;
      if (leaving) {
        checks.push([
          route,
          () => (isFunction(route.canLeave) ? route.canLeave({ ...context, route }) : route.canLeave),
        ]);
      }
    });
    each(router.leaveGuards ?? [], (guard) => {
      if (!answered.has(guard)) {
        checks.push([guard, () => guard(context)]);
      }
    });

    const from = leftEntries.get(router) ?? {
      key: this.entry?.key,
      // the address and not the entry's url, which can stand still in safari 26.x private browsing (webkit 314976)
      url: globalThis.location?.href ?? page?.url,
      place: [globalThis.scrollX, globalThis.scrollY],
      focused: findFocused(),
    };
    const departure = { from, answered };
    departures.set(router, departure);
    if (from.key) {
      places.set(from.key, from.place);
    }
    if (!checks.length) {
      if (answered.size && !matched) {
        router.disarmBeforeUnload();
      }
      return onNavigate.call(this, event);
    }

    const isOurs = this.shouldIntercept(event) && matched;
    // in safari a back that was refused makes the next one skip a page, 27.3 on an iphone too. so there it lands with
    // the page still on screen, and staying goes forward again
    const lands = isOurs && event.navigationType === 'traverse' && isSafari();
    // a guard or a confirm that throws has not said yes. it is taken as a promise that rejects, which
    // keeps the page and tells onError, where an error left to escape here would hand the browser
    // the navigation to do by itself
    let decision;
    try {
      decision = runChecks(checks, context, answered);
    }
    catch (error) {
      decision = Promise.reject(error);
    }

    if (!isPromise(decision)) {
      if (!decision && event.cancelable && !lands) {
        event.preventDefault();
        // refused while a back was being asked about, the address is that one's
        router.returnToPage();
        return;
      }
      if (decision) {
        if (!isOurs) {
          router.disarmBeforeUnload();
        }
        return onNavigate.call(this, event);
      }
    }
    // a refusal the event cannot cancel, a traverse after a reload, rolls back after commit instead
    const decisionPromise = isPromise(decision) ? decision : Promise.resolve(false);

    // external or unrouted links never enter intercept, so async confirmation resumes them explicitly.
    // the approved url is let through once, with beforeunload disarmed, so the modal does not reopen
    if (!isOurs) {
      if (event.cancelable) {
        event.preventDefault();
      }
      decisionPromise.then((allowed) => {
        if (allowed && event.destination?.url && globalThis.location) {
          router.leaveApproved = event.destination.url;
          router.disarmBeforeUnload();
          globalThis.location.assign(event.destination.url);
        }
        else if (!allowed && departures.get(router) === departure) {
          router.returnToPage();
        }
      }, (error) => {
        router.returnToPage();
        router.onError(error);
      });
      return;
    }

    const pending = { signal: event.signal ?? null, decision: decisionPromise, lands };
    router.pendingLeave = pending;
    event.signal?.addEventListener('abort', () => {
      if (router.pendingLeave === pending) {
        router.pendingLeave = null;
      }
    }, { once: true });
    return onNavigate.call(this, event);
  };

  // hold destination guards and data until an open async leave prompt answers
  routerProto.runGuards = async function(matched, navigation) {
    const pending = this.pendingLeave;
    if (pending && (!navigation?.signal || pending.signal === navigation.signal)) {
      if (!(await pending.decision)) {
        return { status: 'cancelled' };
      }
    }
    return runGuards.call(this, matched, navigation);
  };

  routerProto.beforeCommit = async function(work, event, controller) {
    const pending = this.pendingLeave;
    if (pending && (!event?.signal || pending.signal === event.signal)) {
      if (pending.lands) {
        return;
      }
      this.pendingLeave = null;
      let allowed = false;
      try {
        allowed = await pending.decision;
      }
      finally {
        // a link clicked while a back was being asked about
        if (!allowed && !this.isAborted(event.signal)) {
          this.returnToPage();
        }
      }
      if (!allowed) {
        throw new DOMException('Navigation cancelled', 'AbortError');
      }
    }
    return beforeCommit.call(this, work, event, controller);
  };

  routerProto.afterCommit = async function(work, event, options) {
    const pending = this.pendingLeave;
    const { key } = event.destination;
    let taken = null;
    // the page on screen is still the one they left. a first visit has left none
    if (departures.has(this)) {
      leftEntries.set(this, departures.get(this).from);
    }
    if (pending && (!event?.signal || pending.signal === event.signal)) {
      this.pendingLeave = null;
      taken = pending.lands ? takeScroll(event) : null;
      const allowed = await pending.decision.catch((error) => {
        this.onError(error);
      });
      // a no that comes at once would end the navigation with the picture still up
      await taken;
      if (!allowed) {
        // somebody who has gone on before answering is asked again there
        if (!this.isAborted(event.signal)) {
          this.returnToPage();
        }
        throw new DOMException('Navigation cancelled', 'AbortError');
      }
    }
    await afterCommit.call(this, work, event, options);
    if (this.page?.key === key && places.has(key) && (overwritten.delete(key) || taken)) {
      const putBack = () => globalThis.scrollTo(...places.get(key));
      if (isSafari()) {
        await (taken ?? takeScroll(event));
        putBack();
      }
      else {
        // the others put back what they noted as the navigation finishes
        globalThis.navigation?.transition?.finished.then(putBack, noop);
      }
    }
  };

  routerProto.applyCascade = async function(matched, resolved, event = null) {
    leftEntries.delete(this);
    departures.delete(this);
    await applyCascade.call(this, matched, resolved, event);
    this.syncBeforeUnload();
  };

  routerProto.stop = function() {
    closeDialogs();
    this.disarmBeforeUnload();
    this.leaveGuards?.clear();
    this.leaveGuards = null;
    this.pendingLeave = null;
    leftEntries.delete(this);
    departures.delete(this);
    return stop.call(this);
  };
};

export const confirmLeave = (guard, options) => {
  install();
  return needRouter('confirmLeave').confirmLeave(guard, options);
};
