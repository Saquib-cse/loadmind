import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'LoadMind — AI Backend Performance Monitoring',
  description:
    'AI-powered backend performance monitoring dashboard for APIs, traffic analytics, anomaly detection, load testing, and incident investigation.',
  openGraph: {
    title: 'LoadMind — AI Backend Performance Monitoring',
    description:
      'AI-powered backend performance monitoring dashboard for APIs, traffic analytics, anomaly detection, load testing, and incident investigation.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LoadMind — AI Backend Performance Monitoring',
    description:
      'AI-powered backend performance monitoring dashboard for APIs, traffic analytics, anomaly detection, load testing, and incident investigation.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased bg-canvas text-text-primary" suppressHydrationWarning>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
