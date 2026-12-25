import '@nav-router/plugins/head';
import '@nav-router/plugins/preload-intent';
import '@nav-router/plugins/view-transitions';

import { RouterView } from '@nav-router/solid';
import { render } from '@solidjs/web';

import { app } from './routes.js';

// RouterView starts the router and shows its pages
render(() => <RouterView router={app} />, document.getElementById('app'));
