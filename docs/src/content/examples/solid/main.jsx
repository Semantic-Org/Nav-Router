/* playground-hide */
// the playground serves this app under a path of its own, set as the router's base before
// createRouter() runs
import './sandbox.js';
/* playground-hide-end */
import { RouterView } from '@nav-router/solid';
import { render } from '@solidjs/web';

import { router } from './router.jsx';

render(() => <RouterView router={router} />, document.getElementById('root'));
