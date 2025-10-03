import { execSync } from 'child_process';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import runtimeErrorOverlay from '@replit/vite-plugin-runtime-error-modal';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Get the current git commit SHA
const getGitCommitSha = () => {
  // First try to use the environment variable (set during Docker build)
  if (process.env.COMMIT_SHA && process.env.COMMIT_SHA !== 'unknown') {
    return process.env.COMMIT_SHA;
  }

  // Fallback to git command for local development
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch (error) {
    console.warn('Failed to get git commit SHA:', error);
    return 'unknown';
  }
};

// Custom plugin to inject scripts
const injectScriptsPlugin = {
  name: 'inject-scripts',
  transformIndexHtml(html: string) {
    if (process.env.NODE_ENV !== 'production') {
      return html;
    }
    const initialLangScript = `<script>window.INITIAL_ACCEPT_LANGUAGE = {{ACCEPT_LANGUAGE}};</script>`;
    const googleAdSenseScript = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2496450351947502" crossorigin="anonymous"></script>`;
    const commitShaScript = `<script>window.COMMIT_SHA = "${getGitCommitSha()}";</script>`;
    return html.replace(
      '</head>',
      `${initialLangScript}${googleAdSenseScript}${commitShaScript}</head>`,
    );
  },
};

export default defineConfig({
  plugins: [react(), runtimeErrorOverlay(), injectScriptsPlugin],
  resolve: {
    alias: {
      '@db': path.resolve(__dirname, 'db'),
      '@': path.resolve(__dirname, 'client', 'src'),
    },
  },
  root: path.resolve(__dirname, 'client'),
  build: {
    outDir: path.resolve(__dirname, 'dist/public'),
    emptyOutDir: true,
  },
});
