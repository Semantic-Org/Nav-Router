import '@nav-router/plugins/head';
import '@nav-router/plugins/preload-intent';
import '@nav-router/plugins/view-transitions';

import { mount } from 'svelte';

import App from './App.svelte';
import { app } from './routes.js';

window.app = app;
mount(App, { target: document.getElementById('app') });
