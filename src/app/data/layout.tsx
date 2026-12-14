import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: "Public AI model recommendation dataset",
  description: "Explore Bearing’s open dataset of anonymised AI model recommendations, comparisons, choices and outcomes.",
  alternates: { canonical: "/data" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
