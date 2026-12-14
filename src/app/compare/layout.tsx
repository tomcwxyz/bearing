import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: "Compare AI models",
  description: "Compare AI models side by side on your own task and inspect their responses and trade-offs.",
  alternates: { canonical: "/compare" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
