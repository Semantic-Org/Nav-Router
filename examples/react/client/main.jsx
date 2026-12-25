import '@nav-router/plugins/head';
import '@nav-router/plugins/preload-intent';
import '@nav-router/plugins/view-transitions';
import { RouterView } from '@nav-router/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { router } from './routes.js';

// RouterView starts the router. it goes wherever the pages belong, inside any providers the app has
createRoot(document.getElementById('app')).render(
  <StrictMode>
    <RouterView router={router} />
  </StrictMode>,
);
