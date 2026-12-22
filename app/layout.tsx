import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/archivo/standard.css';
import '@fontsource/martian-mono/latin-400.css';
import './globals.css';
import { site } from '@/lib/evidence';
const title = 'Cold agent: Vercel onboarding with no human', description = "An AI agent got a live Vercel site in 6.7 seconds, then was refused an account three times. The full log, for poidh bounty #1626.";
export const metadata: Metadata = {
  metadataBase: new URL(site.url), title, description, alternates: { canonical: '/' },
  openGraph: { title, description, url: '/', siteName: 'Cold agent', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'poidh bounty #1626: an AI agent got a live Vercel site in 6.7 seconds but was refused an account' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ff5a2b' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
