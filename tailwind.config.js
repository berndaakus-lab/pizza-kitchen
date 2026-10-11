/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/context/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary:      '#C41C1C', // logo red circle
          secondary:    '#F5C800', // logo yellow V
          green:        '#27A327', // logo green leaf
          dark:         '#1A1A1A',
          surface:      '#FFF9F5',
          muted:        '#F2EBE3',
          cream:        '#FEF3E2',
          success:      '#27A327',
          error:        '#A01515',
          'text-subtle': '#6B6B6B',
          border:       '#E8DDD5',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm:  '8px',
        md:  '12px',
        lg:  '16px',
        xl:  '20px',
        '2xl': '24px',
      },
      boxShadow: {
        drawer:   '0 -8px 40px rgba(0,0,0,0.18)',
        card:     '0 1px 4px rgba(0,0,0,0.06)',
        elevated: '0 4px 16px rgba(0,0,0,0.10)',
        button:   '0 2px 8px rgba(196,28,28,0.30)',
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in':  'fadeIn 0.25s ease-out',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        slideUp: {
          '0%':   { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
