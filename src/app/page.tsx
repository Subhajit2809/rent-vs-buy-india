import Calculator from '@/components/Calculator';
import { Home, TrendingUp } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white">
              <Home size={18} />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 leading-tight">Rent vs Buy India</h1>
              <p className="text-xs text-gray-400">Monte Carlo Decision Engine</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-xs text-gray-400">
            <TrendingUp size={12} />
            <span>1,000 simulated scenarios per calculation</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-50 to-violet-50 border-b border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
            Should you rent or buy in India?
          </h2>
          <p className="text-gray-500 text-sm sm:text-base max-w-2xl mx-auto">
            Enter your city, budget and assumptions. Our Monte Carlo engine runs 1,000 simulations
            with realistic uncertainty to give you a probabilistic recommendation — not just a single
            number.
          </p>
        </div>
      </section>

      {/* Calculator */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <Calculator />
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-400">
          <p>City data is approximate and for illustrative purposes only. Not financial advice.</p>
          <p>Built with Next.js 14 · Recharts · Monte Carlo simulation</p>
        </div>
      </footer>
    </div>
  );
}
