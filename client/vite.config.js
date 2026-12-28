import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // strictPort: the server's CORS setting allows this exact address, so fail rather than move to 5174
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom', // a simulated browser page, so components can be rendered in Node.js
    setupFiles: './src/test/setup.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
});
