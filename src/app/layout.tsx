import { CallEventsProvider } from "@/features/voice/CallEvents";
import "@fontsource-variable/manrope";
import "./globals.css";
export const metadata = {
  title: "Hearth | Voice booking",
  description: "Book a simulated home service by voice",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Loom adds its blur attribute before hydration. Keep child checks enabled. */}
      <body suppressHydrationWarning>
        <CallEventsProvider>{children}</CallEventsProvider>
      </body>
    </html>
  );
}
