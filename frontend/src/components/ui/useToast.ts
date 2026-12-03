import { createContext, useContext } from 'react'

export interface ToastInput {
  title: string
  message?: string
  /** optional link shown inside the toast */
  to?: string
  linkLabel?: string
}

export interface ToastApi {
  success: (t: ToastInput) => void
  error: (t: ToastInput) => void
}

export const ToastContext = createContext<ToastApi>({ success: () => {}, error: () => {} })

/** `const toast = useToast()` then `toast.success({ title })` or `toast.error({ title, message })`. */
export const useToast = () => useContext(ToastContext)
