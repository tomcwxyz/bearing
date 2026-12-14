import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: "AI model registry",
  description: "Explore AI models by capability, pricing, transparency, sustainability and suitability for your task.",
  alternates: { canonical: "/models" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
