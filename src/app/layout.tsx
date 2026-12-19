import type { Metadata, Viewport } from "next";
import { getCurrentUser } from "@/lib/auth/server";
import { getRequestLocale } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "BrightPath — K-12 school platform",
    template: "%s · BrightPath",
  },
  description:
    "An AI-assisted platform for students, teachers, parents and school leaders, with safety and human review built in.",
};

// Zoom is never restricted: text must stay resizable to 200%.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1b64be",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const locale = await getRequestLocale(user?.locale);
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
