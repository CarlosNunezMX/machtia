import type { Metadata } from "next";
import ThemeRegistry from "@/lib/theme/ThemeRegistry";

export const metadata: Metadata = {
  title: "Machtia",
  description: "Self-hosted classroom platform",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;900&display=swap"
        />
      </head>
      <body style={{ margin: 0, backgroundColor: "#141218", color: "#ffffff" }}>
        <ThemeRegistry>{children}</ThemeRegistry>
      </body>
    </html>
  );
}
