import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Rent vs Buy India — Monte Carlo Calculator';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #eef2ff 0%, #f5f3ff 50%, #faf5ff 100%)',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      >
        {/* Icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            background: '#4f46e5',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M16 6L6 14v12h8v-7h4v7h8V14L16 6z" fill="#fff" opacity="0.95" />
            <path
              d="M10 22l4-5 3 3 5-7"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.6"
            />
          </svg>
        </div>

        {/* Title */}
        <div
          style={{
            fontSize: 52,
            fontWeight: 800,
            color: '#111827',
            lineHeight: 1.1,
            textAlign: 'center',
            marginBottom: 16,
            letterSpacing: '-0.02em',
          }}
        >
          Should You Rent or Buy
        </div>
        <div
          style={{
            fontSize: 52,
            fontWeight: 800,
            color: '#4f46e5',
            lineHeight: 1.1,
            textAlign: 'center',
            marginBottom: 24,
            letterSpacing: '-0.02em',
          }}
        >
          in India?
        </div>

        {/* Subtitle */}
        <div
          style={{
            fontSize: 22,
            color: '#6b7280',
            textAlign: 'center',
            maxWidth: 700,
            lineHeight: 1.4,
          }}
        >
          1,000 Monte Carlo simulations · 50 neighbourhoods · 5 metro cities
        </div>

        {/* Badges */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 32,
          }}
        >
          {['Bengaluru', 'Mumbai', 'Delhi NCR', 'Chennai', 'Kolkata'].map(
            (city) => (
              <div
                key={city}
                style={{
                  padding: '8px 16px',
                  borderRadius: 20,
                  background: '#fff',
                  border: '1px solid #e5e7eb',
                  fontSize: 14,
                  color: '#6b7280',
                }}
              >
                {city}
              </div>
            ),
          )}
        </div>
      </div>
    ),
    { ...size },
  );
}
