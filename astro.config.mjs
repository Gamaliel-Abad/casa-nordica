// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? "https://casa-nordica.abadsolus.com",
  // The dev toolbar sits on top of the first viewport and would contaminate
  // the pixel comparison against the approved comp.
  devToolbar: {
    enabled: false,
  },

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [react()]
});