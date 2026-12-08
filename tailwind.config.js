/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './src/index.html'],
  theme: {
    extend: {
      fontFamily: {
        base: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        // Backgrounds
        bg: 'rgba(255, 255, 255, 0.92)',
        'bg-panel': 'rgba(248, 249, 252, 0.88)',
        'bg-input': 'rgba(0, 0, 0, 0.04)',
        'bg-hover': 'rgba(0, 0, 0, 0.05)',
        'bg-active': 'rgba(0, 0, 0, 0.09)',
        // Borders
        border: 'rgba(0, 0, 0, 0.08)',
        'border-hover': 'rgba(0, 0, 0, 0.18)',
        // Text
        'text-primary': 'rgba(12, 14, 20, 0.95)',
        'text-secondary': 'rgba(55, 62, 82, 0.80)',
        'text-muted': 'rgba(100, 108, 130, 0.65)',
        'text-interim': 'rgba(110, 118, 140, 0.55)',
        // Accents
        live: '#1faa6d',
        'live-glow': 'rgba(31, 170, 109, 0.22)',
        idle: 'rgba(100, 108, 130, 0.45)',
        answer: '#4f6fe0',
        'answer-dim': 'rgba(79, 111, 224, 0.10)',
        warn: '#d4841a',
        error: '#d94044',
        // Buttons — primary (green)
        'btn-primary': 'rgba(31, 170, 109, 0.12)',
        'btn-primary-hover': 'rgba(31, 170, 109, 0.22)',
        'btn-primary-border': 'rgba(31, 170, 109, 0.38)',
        // Buttons — answer (blue)
        'btn-answer': 'rgba(79, 111, 224, 0.12)',
        'btn-answer-hover': 'rgba(79, 111, 224, 0.22)',
        'btn-answer-border': 'rgba(79, 111, 224, 0.38)',
        // Buttons — danger (red)
        'btn-danger': 'rgba(217, 64, 68, 0.12)',
        'btn-danger-hover': 'rgba(217, 64, 68, 0.22)',
        'btn-danger-border': 'rgba(217, 64, 68, 0.38)',
        // Buttons — neutral
        'btn-neutral': 'rgba(0, 0, 0, 0.05)',
        'btn-neutral-hover': 'rgba(0, 0, 0, 0.09)',
        'btn-neutral-border': 'rgba(0, 0, 0, 0.12)',
      },
      fontSize: {
        xs: '10px',
        sm: '11px',
        md: '13px',
        lg: '15px',
        xl: '17px',
      },
      borderRadius: {
        sm: '5px',
        md: '8px',
        lg: '10px',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { opacity: '0.5' },
          '50%': { opacity: '1' },
        },
        pulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(31, 170, 109, 0.22)' },
          '50%': { boxShadow: '0 0 0 5px transparent' },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInLine: {
          from: { opacity: '0', transform: 'translateY(2px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
      },
      animation: {
        breathe: 'breathe 1.2s ease-in-out infinite',
        'breathe-fast': 'breathe 0.8s ease-in-out infinite',
        pulse: 'pulse 2s ease-in-out infinite',
        'fade-up': 'fadeUp 0.4s ease',
        'fade-in': 'fadeIn 0.3s ease',
        'fade-in-line': 'fadeInLine 0.2s ease',
        shimmer: 'shimmer 5s linear infinite',
      },
      backdropBlur: {
        DEFAULT: '14px',
      },
    },
  },
  plugins: [],
};
