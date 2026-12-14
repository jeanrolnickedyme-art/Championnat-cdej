/** Export statique : nécessaire pour Capacitor (APK) et pour GitHub Pages. */
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
module.exports = { output: 'export', images: { unoptimized: true }, trailingSlash: true, basePath: base, assetPrefix: base };
