/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Nunito"', '"Noto Sans Arabic"', "system-ui", "sans-serif"],
        arabic: ['"Noto Sans Arabic"', '"Nunito"', "system-ui", "sans-serif"],
      },
      keyframes: {
        wobble: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%": { transform: "translateX(-8px) rotate(-1.5deg)" },
          "40%": { transform: "translateX(8px) rotate(1.5deg)" },
          "60%": { transform: "translateX(-6px) rotate(-1deg)" },
          "80%": { transform: "translateX(5px) rotate(1deg)" },
        },
        pop: {
          "0%": { transform: "scale(0.92)" },
          "50%": { transform: "scale(1.06)" },
          "100%": { transform: "scale(1)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        confettiFall: {
          "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" },
          "100%": { transform: "translateY(85vh) rotate(540deg)", opacity: "0" },
        },
      },
      animation: {
        wobble: "wobble 0.45s ease-in-out",
        pop: "pop 0.35s ease-out",
        float: "float 2.4s ease-in-out infinite",
        confetti: "confettiFall 1.4s ease-out forwards",
      },
    },
  },
  plugins: [],
};
