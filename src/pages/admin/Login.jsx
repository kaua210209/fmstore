import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import logo from '../../assets/logo.webp'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../contexts/AuthContext'
import { Field } from '../../components/admin/ui'
import { Spinner } from '../../components/ui'

const Shell = ({ title, children }) => (
  <div className="grid min-h-screen place-items-center bg-fundo px-4">
    <div className="w-full max-w-sm">
      <img src={logo} alt="FM Store" className="mx-auto mb-6 h-24" />
      <div className="panel">
        <h1 className="display mb-5 text-4xl text-tinta">{title}</h1>
        {children}
      </div>
    </div>
  </div>
)

export function Login() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { document.title = 'Entrar · FM Store' }, [])
  if (session) return <Navigate to="/admin" replace />
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) { setErr('E-mail ou senha incorretos.'); setBusy(false) }
  }
  return (
    <Shell title="Entrar no painel">
      <form onSubmit={submit} className="space-y-4">
        <Field label="E-mail"><input className="field" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Senha"><input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        {err && <p className="text-sm text-alerta" role="alert">{err}</p>}
        <button className="btn btn-main w-full" disabled={busy}>{busy && <Spinner />} Entrar</button>
        <Link to="/admin/recuperar" className="block text-center text-sm text-texto underline hover:text-tinta">Esqueci minha senha</Link>
      </form>
    </Shell>
  )
}

export function Recover() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/admin/nova-senha` })
    setBusy(false)
    if (error) setErr('Não foi possível enviar agora. Tente de novo em alguns minutos.')
    else setSent(true)
  }
  return (
    <Shell title="Recuperar acesso">
      {sent ? (
        <p className="text-texto">Se esse e-mail tem acesso ao painel, você vai receber um link para criar uma nova senha.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="E-mail do administrador"><input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {err && <p className="text-sm text-alerta" role="alert">{err}</p>}
          <button className="btn btn-main w-full" disabled={busy}>{busy && <Spinner />} Enviar link</button>
        </form>
      )}
      <Link to="/admin/login" className="mt-4 block text-center text-sm text-texto underline hover:text-tinta">Voltar</Link>
    </Shell>
  )
}

export function NewPassword() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [p1, setP1] = useState('')
  const [p2, setP2] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (p1.length < 8) return setErr('Use pelo menos 8 caracteres.')
    if (p1 !== p2) return setErr('As senhas não são iguais.')
    setBusy(true); setErr('')
    const { error } = await supabase.auth.updateUser({ password: p1 })
    setBusy(false)
    if (error) setErr('Não foi possível trocar a senha. Peça um novo link.')
    else navigate('/admin', { replace: true })
  }
  return (
    <Shell title="Nova senha">
      {!loading && !session ? (
        <p className="text-texto">Esse link expirou ou já foi usado. <Link className="underline" to="/admin/recuperar">Peça um novo</Link>.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nova senha"><input className="field" type="password" autoComplete="new-password" required value={p1} onChange={(e) => setP1(e.target.value)} /></Field>
          <Field label="Repita a senha"><input className="field" type="password" autoComplete="new-password" required value={p2} onChange={(e) => setP2(e.target.value)} /></Field>
          {err && <p className="text-sm text-alerta" role="alert">{err}</p>}
          <button className="btn btn-main w-full" disabled={busy}>{busy && <Spinner />} Salvar senha</button>
        </form>
      )}
    </Shell>
  )
}
