import fs from 'fs';
import { type Server } from 'http';
import path, { dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import { nanoid } from 'nanoid';
import {
  createLogger,
  createServer as createViteServer,
  type ViteDevServer,
} from 'vite';

import viteConfig from '../vite.config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const viteLogger = createLogger();

dotenv.config();

export function log(message: string, source = 'express') {
  const formattedTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

interface TemplateOptions {
  acceptLanguage: string;
  isDev?: boolean;
}

/**
 * Process the template by replacing placeholders and adding development-specific changes
 */
async function processTemplate(
  template: string,
  options: TemplateOptions,
): Promise<string> {
  const { acceptLanguage, isDev } = options;

  if (isDev) {
    // Append a version query param to the main.tsx script (as before)
    template = template.replace(
      `src="/src/main.tsx"`,
      `src="/src/main.tsx?v=${nanoid()}"`,
    );
  }

  // Replacing the accept-language placeholder with the actual value
  return template.replace(
    /{{ACCEPT_LANGUAGE}}/g,
    JSON.stringify(acceptLanguage),
  );
}

/**
 * Handle template requests for both development and production environments
 */
async function handleTemplateRequest(
  req: Request,
  res: Response,
  next: NextFunction,
  templatePath: string,
  vite?: ViteDevServer,
) {
  try {
    // always reload the index.html file from disk in case it changes
    let template = await fs.promises.readFile(templatePath, 'utf-8');
    const acceptLanguage = req.headers['accept-language'] || '';

    template = await processTemplate(template, {
      acceptLanguage,
      isDev: !!vite,
    });

    if (vite) {
      // Transforming the HTML via Vite in development mode
      template = await vite.transformIndexHtml(req.originalUrl, template);
    }

    res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
  } catch (error) {
    if (vite) {
      vite.ssrFixStacktrace(error as Error);
    }
    next(error);
  }
}

/**
 * Set up Vite development server with hot module replacement
 */
export async function setupVite(app: Express, server: Server) {
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: {
      middlewareMode: true,
      hmr: { server },
    },
    appType: 'custom',
  });

  const clientTemplate = path.resolve(__dirname, '..', 'client', 'index.html');

  // Handling the root path
  app.get('/', (req, res, next) =>
    handleTemplateRequest(req, res, next, clientTemplate, vite),
  );
  app.use(vite.middlewares);
  // Handling all other paths
  app.use('*name', (req, res, next) =>
    handleTemplateRequest(req, res, next, clientTemplate, vite),
  );
}

/**
 * Setting up static file serving for production environment
 */
export function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, 'public');

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  const indexFile = path.resolve(distPath, 'index.html');

  // Handling the root path
  app.get('/', (req, res, next) =>
    handleTemplateRequest(req, res, next, indexFile),
  );
  // Serving static files from the build directory
  app.use(express.static(distPath));
  // fall through to index.html if the file doesn't exist
  app.use('/*name', (req, res, next) =>
    handleTemplateRequest(req, res, next, indexFile),
  );
}
