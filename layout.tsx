import './globals.css';
import type { Metadata, Viewport } from 'next';

const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const metadata: Metadata = {
  title: 'Championnat de Foot du CDEJ HA0917',
  applicationName: 'Football Manager',
  manifest: `${base}/manifest.webmanifest`,
};
export const viewport: Viewport = { themeColor: '#0b1f4d', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="fr"><body>{children}</body></html>);
}
