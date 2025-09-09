import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import "./globals.css"

export const metadata: Metadata = {
  title: "GYMPRO - Sistema de Gestión de Gimnasio",
  description: "Sistema profesional de gestión de gimnasio con control de asistencias, membresías y pagos",
  generator: "v0.app",
  manifest: "/manifest.json",
  keywords: ["gimnasio", "fitness", "gestión", "asistencias", "membresías", "pagos", "gym", "management"],
  authors: [{ name: "GYMPRO Team" }],
  creator: "GYMPRO",
  publisher: "GYMPRO",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: "/icon-192x192.jpg",
    shortcut: "/icon-192x192.jpg",
    apple: "/icon-192x192.jpg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GYMPRO",
  },
  openGraph: {
    type: "website",
    siteName: "GYMPRO",
    title: "GYMPRO - Sistema de Gestión de Gimnasio",
    description: "Sistema profesional de gestión de gimnasio con control de asistencias, membresías y pagos",
  },
  twitter: {
    card: "summary",
    title: "GYMPRO - Sistema de Gestión de Gimnasio",
    description: "Sistema profesional de gestión de gimnasio con control de asistencias, membresías y pagos",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <head>
        <meta name="theme-color" content="#f97316" />
        <meta name="background-color" content="#000000" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="GYMPRO" />
        <meta name="application-name" content="GYMPRO" />
        <meta name="msapplication-TileColor" content="#f97316" />
        <meta name="msapplication-tap-highlight" content="no" />

        <link rel="icon" type="image/png" sizes="32x32" href="/icon-32x32.jpg" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icon-16x16.jpg" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icon-192x192.jpg" />
        <link rel="mask-icon" href="/icon-192x192.jpg" color="#f97316" />

        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js')
                    .then(function(registration) {
                      console.log('GYMPRO: Service Worker registered successfully:', registration.scope);
                    })
                    .catch(function(error) {
                      console.log('GYMPRO: Service Worker registration failed:', error);
                    });
                });
              }
            `,
          }}
        />
      </head>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
        <Suspense fallback={null}>{children}</Suspense>
        <Analytics />
      </body>
    </html>
  )
}
