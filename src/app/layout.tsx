export const metadata = { title: "AMINA OS" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: 24, maxWidth: 960 }}>{children}</body>
    </html>
  );
}
