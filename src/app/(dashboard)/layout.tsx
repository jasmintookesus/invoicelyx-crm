import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Sidebar } from "@/components/layout/sidebar"
import { ToastProvider } from "@/components/ui/toast-provider"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata: Metadata = {
  title: "Business CRM - Modern Business Management",
  description: "A comprehensive CRM, invoicing, and business management platform",
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
      <ToastProvider>
        <TooltipProvider>
          <Sidebar>{children}</Sidebar>
        </TooltipProvider>
      </ToastProvider>
    </div>
  )
}
