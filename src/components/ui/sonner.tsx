"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckIcon, InfoIcon, TriangleAlertIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="bottom-center"
      // Float above the fixed weekly footer / download bar so its buttons stay clickable.
      offset={{ bottom: 112 }}
      mobileOffset={{ bottom: 88 }}
      icons={{
        success: (
          <span className="grid size-6 place-items-center rounded-full bg-success text-primary">
            <CheckIcon className="size-3.5" strokeWidth={3.2} />
          </span>
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <span className="grid size-6 place-items-center rounded-full bg-destructive text-sm font-black text-primary-foreground">!</span>
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--primary)",
          "--normal-text": "var(--primary-foreground)",
          "--normal-border": "transparent",
          "--border-radius": "9999px",
          "--width": "560px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast inset-x-0! mx-auto! w-fit! max-w-full! gap-3! py-3.5! pr-[22px]! pl-4! text-[15px]! tracking-[-0.3px]! shadow-[0_8px_24px_rgb(0_0_0/18%)]!",
          icon: "m-0! size-6!",
          title: "font-semibold!",
          description: "text-primary-foreground/70!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
