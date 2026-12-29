import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [role, setRole] = useState(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  const uid = session?.user?.id
  useEffect(() => {
    if (session === undefined) return
    if (!uid) return setRole(null)
    setRole(undefined)
    supabase.from('admins').select('role').eq('user_id', uid).maybeSingle().then(({ data }) => setRole(data?.role ?? null))
  }, [uid, session === undefined]) // eslint-disable-line
  return (
    <Ctx.Provider value={{ session, role, isOwner: role === 'dono', loading: session === undefined || (!!uid && role === undefined), logout: () => supabase.auth.signOut() }}>
      {children}
    </Ctx.Provider>
  )
}
