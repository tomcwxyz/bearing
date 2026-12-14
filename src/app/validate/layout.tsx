import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: "Validate your AI model choice",
  description: "Check whether your existing AI model is a good fit for your task and priorities.",
  alternates: { canonical: "/validate" },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
