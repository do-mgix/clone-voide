import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const trailingSlashRedirects = new Set(['/evove', '/infinitv', '/st-clock']);

const devRewrites = [
  { from: /^\/loja\/?$/, to: '/src/modules/storefront/presentation/store.html' },
  { from: /^\/catalogo\/?$/, to: '/src/modules/catalog/presentation/catalog.html' },
  { from: /^\/produto\/.*$/, to: '/src/modules/catalog/presentation/product.html' },
  { from: /^\/carrinho\/?$/, to: '/src/modules/cart/presentation/cart.html' },
  { from: /^\/checkout\/?$/, to: '/src/modules/checkout/presentation/checkout.html' },
  { from: /^\/pedidos\/?$/, to: '/src/modules/orders/presentation/orders.html' },
  { from: /^\/conta\/?$/, to: '/src/modules/user/presentation/account.html' },
  { from: /^\/entrar\/?$/, to: '/src/modules/user/presentation/login.html' },
  { from: /^\/cadastro\/?$/, to: '/src/modules/user/presentation/register.html' },
  { from: /^\/entrar\/google\/?$/, to: '/src/modules/user/presentation/google-login.html' },
  { from: /^\/cadastro\/completar\/?$/, to: '/src/modules/user/presentation/complete-profile.html' },
  { from: /^\/evove\/$/, to: '/evove/index.html' },
  { from: /^\/infinitv\/$/, to: '/infinitv/index.html' },
  { from: /^\/st-clock\/$/, to: '/st-clock/index.html' },
];

function createMpaMiddleware() {
  return (req, res, next) => {
    const rawUrl = req.url ?? '';
    const [pathname, query] = rawUrl.split('?');

    if (trailingSlashRedirects.has(pathname)) {
      res.statusCode = 301;
      res.setHeader('Location', `${pathname}/${query ? `?${query}` : ''}`);
      res.end();
      return;
    }

    const match = devRewrites.find((r) => r.from.test(pathname));
    if (match) {
      req.url = match.to + (query ? `?${query}` : '');
    }
    next();
  };
}

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'react',
  },
  server: {
    fs: { allow: ['.'] },
  },
  plugins: [
    {
      name: 'mpa-dev-rewrites',
      configureServer(server) {
        server.middlewares.use(createMpaMiddleware());
      },
      configurePreviewServer(server) {
        server.middlewares.use(createMpaMiddleware());
      },
    },
  ],
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        hub: resolve(__dirname, 'index.html'),
        store: resolve(__dirname, 'src/modules/storefront/presentation/store.html'),
        cart: resolve(__dirname, 'src/modules/cart/presentation/cart.html'),
        catalog: resolve(__dirname, 'src/modules/catalog/presentation/catalog.html'),
        product: resolve(__dirname, 'src/modules/catalog/presentation/product.html'),
        account: resolve(__dirname, 'src/modules/user/presentation/account.html'),
        login: resolve(__dirname, 'src/modules/user/presentation/login.html'),
        register: resolve(__dirname, 'src/modules/user/presentation/register.html'),
        googleLogin: resolve(__dirname, 'src/modules/user/presentation/google-login.html'),
        completeProfile: resolve(__dirname, 'src/modules/user/presentation/complete-profile.html'),
        checkout: resolve(__dirname, 'src/modules/checkout/presentation/checkout.html'),
        orders: resolve(__dirname, 'src/modules/orders/presentation/orders.html'),
      },
    },
  },
});
