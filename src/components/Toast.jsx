import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'

const Ctx = createContext(() => {})
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }) {
  const [t, setT] = useState(null)
  const timer = useRef()
  const toast = useCallback((message, kind = 'ok') => {
    clearTimeout(timer.current)
    setT({ message, kind, id: Date.now() })
    timer.current = setTimeout(() => setT(null), kind === 'erro' ? 6000 : 3200)
  }, [])
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex justify-center px-4" role="status" aria-live="polite">
        {t && (
          <div key={t.id} className={`pointer-events-auto flex max-w-md items-start gap-2.5 rounded-lg px-4 py-3 text-sm font-medium shadow-2xl ${t.kind === 'erro' ? 'bg-alerta text-white' : 'bg-tinta text-fundo'}`}>
            {t.kind === 'erro' ? <AlertCircle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ouro-claro" />}
            <span>{t.message}</span>
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}
