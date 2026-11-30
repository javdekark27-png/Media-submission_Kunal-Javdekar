import "./globals.css";

export const metadata = {
  title: "ExecBrief — 1,000 articles, 5 minutes",
  description: "Personalised AI news briefings for Indian executives, grounded in reputed sources.",
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#13203a" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
