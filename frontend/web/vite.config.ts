import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { seoFiles } from './seo.plugin'

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => {
  // Only these plugins run at build time. (An optional, git-ignored `.vite-source-tags.js` used to be
  // loaded here if present; it was removed so no hidden local file can run during a build.)
  const plugins = [react(), tailwindcss(), seoFiles()];

  const env = loadEnv(mode, process.cwd(), ['VITE_', 'NEXT_PUBLIC_']);
  const processEnvDefines: Record<string, string> = {};
  for (const [key, value] of Object.entries(env)) {
    processEnvDefines[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    plugins,
    envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
    define: processEnvDefines,
    build: {
      rollupOptions: {
        output: {
          // Libraries change rarely, so keep them in their own long-cached files.
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
          },
        },
      },
    },
  };
})
