/* playground-hide */
// the playground serves this app under a path of its own, set as the router's base before
// createRouter() runs
import './sandbox.js';
/* playground-hide-end */
import { RouterView } from '@nav-router/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { router } from './router.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterView router={router} />
  </StrictMode>,
);
