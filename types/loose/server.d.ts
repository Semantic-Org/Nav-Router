// the server entry for TypeScript older than 6.0. see loose/index.d.ts for why these read nothing
import { View } from './index.js';
import type { Router } from './index.js';

export interface ServerPage<AppRouter extends Router = Router> {
  status: 200 | 302 | 403 | 404 | 500;
  location: string | null;
  title: string;
  html: string;
  data: Record<string, any>;
  router: AppRouter;
}

export interface ResolvePageOptions<AppRouter extends Router = Router> {
  View?: typeof View;
  prepare?: (router: AppRouter) => void | Promise<void>;
  render?: (router: AppRouter) => string | Promise<string>;
}

export class ServerDomView extends View {
  fills: Record<string, ServerDomView[]>;
  raw: string;
  toHtml(): string;
}

export function withRouter<Result>(router: Router, fn: () => Result): Result;
export function withRouter<Result>(fn: () => Result): Result;

export function prepareServerRouter<AppRouter extends Router = Router>(
  router: AppRouter,
  options?: Pick<ResolvePageOptions<AppRouter>, 'View' | 'prepare'>,
): () => string | null;

export function resolvePage<AppRouter extends Router = Router>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: ResolvePageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;

export function renderPage<AppRouter extends Router = Router>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: ResolvePageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;
