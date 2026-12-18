"use client"

import { toast as sonnerToast } from "sonner"

export interface ToastOptions {
  title?: string
  description?: string
  variant?: "default" | "success" | "destructive" | "warning"
}

export function toast({ title, description, variant = "default" }: ToastOptions) {
  const message = title ?? description ?? ""
  const options = title && description ? { description } : undefined

  switch (variant) {
    case "success":
      return sonnerToast.success(message, options)
    case "destructive":
      return sonnerToast.error(message, options)
    case "warning":
      return sonnerToast.warning(message, options)
    default:
      return sonnerToast(message, options)
  }
}

export function useToast() {
  return {
    toast,
    dismiss: sonnerToast.dismiss,
  }
}
