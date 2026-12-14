import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: "About Bearing",
  description: "Learn how Bearing recommends AI models using transparent scoring, task requirements and your priorities.",
  alternates: { canonical: "/about" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
