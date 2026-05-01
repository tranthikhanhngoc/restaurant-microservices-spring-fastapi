/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                // Ghi đè font serif mặc định bằng Playfair Display
                serif: ['"Playfair Display"', 'serif'],
                // Ghi đè font sans mặc định bằng Roboto (hoặc Inter/Arial tùy bạn)
                sans: ['"Roboto"', 'sans-serif'],
            },
            colors: {
                'admin-primary': {
                    50: '#ecfeff',
                    100: '#cffafe',
                    200: '#a5f3fc',
                    300: '#67e8f9',
                    400: '#22d3ee',
                    500: '#06b6d4', // Nguyên bản cyan-500
                    600: '#0891b2', // Nguyên bản cyan-600
                    700: '#0e7490',
                    800: '#155e75',
                    900: '#164e63',
                },
                'admin-secondary': {
                    50: '#eff6ff',
                    100: '#dbeafe',
                    200: '#bfdbfe',
                    300: '#93c5fd',
                    400: '#60a5fa',
                    500: '#3b82f6', // Nguyên bản blue-500
                    600: '#2563eb', // Nguyên bản blue-600
                    700: '#1d4ed8',
                    800: '#1e40af',
                    900: '#1e3a8a',
                },
                'receptionist-primary': {
                    50: '#faf5ff',
                    100: '#f3e8ff',
                    200: '#e9d5ff',
                    300: '#d8b4fe',
                    400: '#c084fc',
                    500: '#a855f7', // Nguyên bản purple-500
                    600: '#9333ea', // Nguyên bản purple-600
                    700: '#7e22ce',
                    800: '#6b21a8',
                    900: '#581c87',
                }
            }
        },
    },
    plugins: [],
}