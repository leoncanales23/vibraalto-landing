import app from '../src/app.js';
export const onRequest = ({ request, env }) => app.fetch(request, env);
