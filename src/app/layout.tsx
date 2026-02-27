import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://rentorbuy.in'),
  title: 'Rent vs Buy India — Monte Carlo Calculator',
  description:
    'Should you rent or buy a home in India? Compare both paths across 1,000 Monte Carlo simulations with real neighbourhood data for Bengaluru, Mumbai, Delhi NCR, Chennai & Kolkata.',
  keywords: [
    'rent vs buy India',
    'home buying calculator India',
    'Monte Carlo simulation',
    'property investment India',
    'rent or buy house India',
    'EMI calculator',
    'real estate India 2025',
  ],
  openGraph: {
    title: 'Rent vs Buy India — Monte Carlo Decision Engine',
    description:
      'Enter your city, budget & assumptions. Our engine runs 1,000 simulations with realistic uncertainty to give you a probabilistic buy-vs-rent recommendation.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'Rent vs Buy India',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rent vs Buy India — Monte Carlo Calculator',
    description:
      'Should you rent or buy? 1,000 simulations, 50 neighbourhoods, one clear answer.',
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-gray-50 text-gray-900`}>
        {children}
      </body>
    </html>
  );
}
