/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        slateGlass: "#0f172a",
        lagoon: "#14b8a6",
        coral: "#fb7185",
        ember: "#f59e0b"
      },
      fontFamily: {
        display: ["\"Space Grotesk\"", "\"Avenir Next\"", "sans-serif"],
        body: ["\"IBM Plex Sans\"", "\"Segoe UI\"", "sans-serif"]
      },
      boxShadow: {
        glass: "0 20px 60px rgba(15, 23, 42, 0.24)"
      },
      backgroundImage: {
        mesh:
          "radial-gradient(circle at top left, rgba(20, 184, 166, 0.25), transparent 32%), radial-gradient(circle at top right, rgba(251, 113, 133, 0.2), transparent 28%), linear-gradient(135deg, rgba(15,23,42,0.98), rgba(30,41,59,0.95))"
      }
    }
  },
  plugins: []
};
