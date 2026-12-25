import '@nav-router/plugins/head';
import '@nav-router/plugins/preload-intent';
import '@nav-router/plugins/view-transitions';

import { RouterView } from '@nav-router/preact';
import { render } from 'preact';

import { app } from './routes.js';

window.app = app;
render(<RouterView router={app} />, document.getElementById('app'));
