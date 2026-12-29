import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { loadStore } from '../services/store'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

export function StoreProvider({ children }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const refresh = useCallback(
    () => loadStore().then((d) => { setData(d); setError(false) }).catch((e) => { console.error(e); setError(true) }),
    [],
  )
  useEffect(() => {
    refresh()
    const onFocus = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onFocus)
    return () => document.removeEventListener('visibilitychange', onFocus)
  }, [refresh])
  return <Ctx.Provider value={{ ...data, ready: !!data, error, refresh }}>{children}</Ctx.Provider>
}
