// classes
export { createNavigator, Navigator } from './navigator.js';
export { Route, route } from './route.js';
export { createRouter, Router, router } from './router.js';
export { ComponentView, DomView, View } from './view.js';

// helpers
export { canAccess } from './helpers/can-access.js';
export { html } from './helpers/html.js';
export { isActive } from './helpers/is-active.js';
export { isCurrent } from './helpers/is-current.js';
export { isLazy, lazy } from './helpers/lazy.js';
export {
  back,
  forward,
  getRouter,
  href,
  match,
  navigate,
  invalidate,
  reload,
  replace,
  setRouter,
  setRouterScope,
  traverseTo,
} from './helpers/router.js';
export { update } from './helpers/update.js';

/*
  The types below are the ones somebody writes: an app, in its own files, and a plugin or an
  integration, to declare into. Everything the declarations use to read the routes stays inside
  types/, and shows in an editor without being importable.
*/

// said once by the app, beside its router
export type { Register } from './register.js';

// a route by its name
export type { Args, Data, LinkTo, Params, Query, RouteName } from './register.js';
export type {
  CacheContext,
  DataContext,
  HookContext,
  LayoutContext,
  LifecycleContext,
  TitleContext,
  ViewContext,
} from './register.js';

// what a data function may hand back, a route built in code, and what the router's state and verbs are made of
export type { NotFound, RouteOptions } from './route-options.js';
export type { ActiveRoute, Match, NavigateOptions, NavigationResult, Page, StartOptions, UrlTarget } from './router.js';

// what html`` answers with, for a function that writes a part of a view
export type { Html } from './helpers/html.js';

// for a plugin or an integration to declare into, and to type a router() of its own
export type { RegisteredRouter } from './register.js';
export type { AnyRoutes } from './route-map.js';
export type { RouteExtensions, ViewKinds, ViewProps } from './route-options.js';
export type { RouterOptions, RouterSettings, RoutesOf } from './router.js';
