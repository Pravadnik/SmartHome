import { useEffect, useState } from 'react'

interface ToastItem {
  id: number
  message: string
  type: 'info' | 'success' | 'warning'
}

let addToastFn: ((msg: string, type?: ToastItem['type']) => void) | null = null

export function toast(message: string, type: ToastItem['type'] = 'info') {
  addToastFn?.(message, type)
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  useEffect(() => {
    addToastFn = (message, type = 'info') => {
      const id = Date.now()
      setToasts((prev) => [...prev.slice(-4), { id, message, type }])
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500)
    }
    return () => { addToastFn = null }
  }, [])

  if (toasts.length === 0) return null

  const colors: Record<ToastItem['type'], string> = {
    info:    'bg-slate-800 border-slate-600 text-white',
    success: 'bg-green-900/80 border-green-700 text-green-100',
    warning: 'bg-yellow-900/80 border-yellow-700 text-yellow-100',
  }

  return (
    <div className="fixed top-16 right-4 z-[200] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-2.5 rounded-xl border shadow-xl text-sm font-medium animate-fadeIn ${colors[t.type]}`}
        >
          {t.message}
        </div>
      ))}
    </div>
  )
}
