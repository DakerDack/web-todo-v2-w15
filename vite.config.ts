import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { localMockApi } from './mock/mockApi';

export default defineConfig({
  plugins: [react(), localMockApi()],
  server: { open: true },
});
