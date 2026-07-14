/** @type {import('tailwindcss').Config} */
export default {
  // Scope Tailwind's utilities+reset to the editor UI only (elements without
  // .theme-skin ancestor). Theme skins use their own hand-written CSS so
  // Tailwind's preflight must not leak into them.
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        panel: '#ffffff',
        ink: '#1f2328',
        muted: '#656d76',
        line: '#e1e4e8',
      },
    },
  },
  plugins: [],
}
