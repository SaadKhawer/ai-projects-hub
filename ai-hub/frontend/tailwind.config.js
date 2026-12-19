/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '12': ['12px', { lineHeight: '1.5' }],
        '14': ['14px', { lineHeight: '1.6' }],
        '16': ['16px', { lineHeight: '1.6' }],
        '20': ['20px', { lineHeight: '1.35' }],
        '28': ['28px', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        '40': ['40px', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        '56': ['56px', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
      },
      colors: {
        base: 'var(--bg-base)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        'subtle-border': 'var(--border-subtle)',
        'strong-border': 'var(--border-strong)',
        primary: 'var(--text-primary)',
        secondary: 'var(--text-secondary)',
        muted: 'var(--text-muted)',
        brand: 'var(--brand-solid)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
      },
      borderRadius: {
        '8': '8px',
        '12': '12px',
        '16': '16px',
        '20': '20px',
        '24': '24px',
        '28': '28px',
        '32': '32px',
      },
      boxShadow: {
        soft: 'var(--shadow-soft)',
        card: 'var(--shadow-card)',
        glow: 'var(--shadow-brand-glow)',
      },
    },
  },
  plugins: [],
}
