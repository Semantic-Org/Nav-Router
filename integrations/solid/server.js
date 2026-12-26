import { generateHydrationScript, renderToStream } from '@solidjs/web';
import { resolvePage } from 'nav-router/server';
import { createComponent, Errored, getOwner } from 'solid-js';
import { SolidView } from './index.js';

export { withRouter } from 'nav-router/server';

// on a server solid hands a boundary an error with its message taken out, and the real one to onError, which can
// come after. so a view that threw is only noted here, and told once the page has been rendered
class ServerView extends SolidView {
  render() {
    const draw = () => {
      this.scope = getOwner().id;
      return createComponent(this.view, this.props);
    };
    const fallback = () => {
      this.router.screen.failed.add(this);
      this.destroy();
    };
    return Errored({
      get children() {
        return draw();
      },
      fallback,
    });
  }

  // what this view threw, by the ids solid gives each place: its own boundary met it, or a <Loading> inside it
  findError(errors) {
    const { scope } = this;
    return errors.find(({ handling, boundary = '' }) =>
      handling === 'client' ? boundary.startsWith(scope) : scope.startsWith(boundary)
    )?.error;
  }
}

export const renderPage = async (url, createRouter, { shell, manifest } = {}) => {
  let head = '';

  const render = async (router) => {
    const { screen } = router;
    const { top } = screen;
    const errors = [];
    screen.failed = new Set();
    Object.assign(top, { page: router.page, user: router.user });
    // awaited, a stream is the whole page, with what its <Loading> waited for
    const html = await renderToStream(() => (shell ? shell(router) : top.take(router)), {
      manifest,
      onError(error, { handling, boundary }) {
        errors.push({ error, handling, boundary });
      },
      onHead(tags) {
        head = tags;
      },
    });
    // outside every view, so there is no page
    const failure = errors.find(({ handling }) => handling === 'failed');
    if (failure) {
      throw failure.error;
    }
    for (const view of screen.failed) {
      view.fail(view.findError(errors));
    }
    return html;
  };

  const page = await resolvePage(url, createRouter, {
    View: ServerView,
    prepare: (router) => router.screen.hold(router),
    render,
  });
  return {
    ...page,
    // with no data for its routes the browser renders the page new, since solid wouldn't compare it with an error view
    data: page.status === 500 ? {} : page.data,
    head: page.location ? '' : generateHydrationScript() + head,
  };
};
