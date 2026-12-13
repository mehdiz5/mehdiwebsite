import { defineConfig } from 'astro/config';
import cv from './scripts/cv.mjs';

export default defineConfig({
  output: 'static',
  integrations: [cv],
  devToolbar: { enabled: false },
});
