import { Suspense } from "react"
import type { Metadata } from "next"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { Toaster } from "@/components/ui/sonner"
import { AuthProvider } from "@/components/auth/auth-provider"
import { LanguageProvider } from "@/components/i18n/language-provider"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Rangeela Star | Football Tournaments & Community Platform",
    template: "%s | Rangeela Star",
  },
  description:
    "Your home for football matches, tournaments, and community stories in Tirilbasa, Chaibasa.",
  icons: {
    icon: "/images/logo-transparent.png",
    shortcut: "/images/logo-transparent.png",
    apple: "/images/logo.jpeg",
  },
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <LanguageProvider>
          <AuthProvider>
            <Suspense
              fallback={
                <div className="h-[69px] w-full border-b border-border bg-white" />
              }
            >
              <Navbar />
            </Suspense>
            <main className="flex-1">{children}</main>
            <Footer />
            <Toaster />
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  )
}
