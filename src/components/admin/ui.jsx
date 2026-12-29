import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react'
import { upload } from '../../services/admin'
import { useToast } from '../Toast'
import { STATUS, PAY_STATUS } from '../../lib/format'

export function useAsync(fn, deps = []) {
  const [s, setS] = useState({ data: null, error: null, loading: true })
  const n = useRef(0)
  const run = useCallback(() => {
    const id = ++n.current
    setS((x) => ({ ...x, loading: true }))
    return fn()
      .then((data) => id === n.current && setS({ data, error: null, loading: false }))
      .catch((error) => { console.error(error); id === n.current && setS({ data: null, error, loading: false }) })
  }, deps) // eslint-disable-line
  useEffect(() => { run() }, [run])
  return { ...s, reload: run }
}

export const Page = ({ title, actions, children }) => (
  <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="display text-4xl text-tinta sm:text-5xl">{title}</h1>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
    {children}
  </div>
)

export const Load = ({ s, children }) =>
  s.loading && !s.data ? (
    <div className="flex items-center gap-2 py-10 text-mudo"><Loader2 className="animate-spin" size={20} /> Carregando…</div>
  ) : s.error ? (
    <div className="panel text-texto">Não foi possível carregar. <button className="underline" onClick={s.reload}>Tentar de novo</button></div>
  ) : (
    children(s.data)
  )

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef()
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.focus()
    const esc = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = ''; prev?.focus?.() }
  }, []) // eslint-disable-line
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/75 sm:place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-tinta/10 bg-painel p-5 outline-none sm:rounded-2xl sm:p-6 ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display text-3xl text-tinta">{title}</h2>
          <button onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label="Fechar"><X size={22} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

const ConfirmCtx = createContext(() => Promise.resolve(false))
export const useConfirm = () => useContext(ConfirmCtx)
export function ConfirmProvider({ children }) {
  const [c, setC] = useState(null)
  const ask = useCallback((opts) => new Promise((resolve) => setC({ ...opts, resolve })), [])
  const done = (v) => { c.resolve(v); setC(null) }
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {c && (
        <Modal title={c.title} onClose={() => done(false)}>
          <p className="text-texto">{c.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn btn-dark" onClick={() => done(false)}>Voltar</button>
            <button className="btn btn-main" onClick={() => done(true)}>{c.action || 'Confirmar'}</button>
          </div>
        </Modal>
      )}
    </ConfirmCtx.Provider>
  )
}

export const Toggle = ({ checked, onChange, label, disabled }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-40 ${checked ? 'bg-marca' : 'bg-linha'}`}>
    <span className={`absolute left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
  </button>
)

export const Check = ({ checked, onChange, children }) => (
  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-texto">
    <input type="checkbox" className="h-5 w-5 accent-marca" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {children}
  </label>
)

export const Field = ({ label, hint, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="label">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-mudo">{hint}</span>}
  </label>
)

export function ImageInput({ value, onChange, folder = 'geral', label = 'Imagem', ratio = 'aspect-[4/3]' }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const pick = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try { onChange(await upload(file, folder)) } catch (err) { toast(err.message, 'erro') } finally { setBusy(false) }
  }
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-3">
        <div className={`${ratio} w-28 shrink-0 overflow-hidden rounded-lg border border-tinta/10 bg-linha`}>
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-mudo"><ImagePlus size={24} /></div>}
        </div>
        <div className="flex flex-col gap-2">
          <label className="btn btn-dark cursor-pointer !min-h-10 !px-4 !text-base">
            {busy ? <Loader2 className="animate-spin" size={16} /> : null} {value ? 'Trocar' : 'Escolher imagem'}
            <input type="file" accept="image/*" className="sr-only" onChange={pick} disabled={busy} />
          </label>
          {value && <button type="button" className="flex items-center gap-1 text-sm text-mudo hover:text-tinta" onClick={() => onChange('')}><Trash2 size={14} /> Remover</button>}
        </div>
      </div>
    </div>
  )
}

export const StatusBadge = ({ status }) => {
  const tone = status === 'cancelado' ? 'bg-alerta text-white' : status === 'concluido' ? 'bg-tinta text-fundo' : status === 'aguardando_confirmacao' || status === 'aguardando_pagamento' ? 'bg-linha text-texto' : 'bg-marca text-fundo'
  return <span className={`inline-block whitespace-nowrap rounded px-2 py-1 text-xs font-semibold ${tone}`}>{STATUS[status]}</span>
}
export const PayBadge = ({ status }) => (
  <span className={`inline-block whitespace-nowrap rounded px-2 py-1 text-xs font-semibold ${status === 'confirmado' ? 'bg-tinta text-fundo' : status === 'pendente' ? 'bg-linha text-texto' : 'bg-alerta text-white'}`}>{PAY_STATUS[status]}</span>
)

export const Th = ({ children, className = '' }) => <th className={`whitespace-nowrap px-3 py-3 text-left text-sm font-medium text-mudo ${className}`}>{children}</th>
export const Td = ({ children, className = '' }) => <td className={`px-3 py-3 align-middle ${className}`}>{children}</td>
export const Table = ({ children }) => (
  <div className="overflow-x-auto rounded-xl border border-tinta/10 bg-painel">
    <table className="w-full min-w-[640px] text-sm text-texto [&_tbody_tr]:border-t [&_tbody_tr]:border-tinta/8">{children}</table>
  </div>
)

export const pad = (n) => String(n).padStart(2, '0')
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export function rangeFor(key) {
  const now = new Date()
  const back = (n) => { const d = new Date(now); d.setDate(d.getDate() - n + 1); return ymd(d) }
  if (key === 'hoje') return { from: ymd(now), to: ymd(now) }
  if (key === '7') return { from: back(7), to: ymd(now) }
  if (key === '30') return { from: back(30), to: ymd(now) }
  if (key === 'mes') return { from: ymd(new Date(now.getFullYear(), now.getMonth(), 1)), to: ymd(now) }
  if (key === 'ano') return { from: `${now.getFullYear()}-01-01`, to: ymd(now) }
  if (key === 'tudo') return { from: '', to: '' }
  return null
}

export function PeriodFilter({ value, onChange }) {
  const opts = [['hoje', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['mes', 'Este mês'], ['ano', 'Este ano'], ['tudo', 'Tudo'], ['custom', 'Escolher datas']]
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label><span className="sr-only">Período</span>
        <select className="field !w-auto" value={value.key} onChange={(e) => { const k = e.target.value; onChange(k === 'custom' ? { ...value, key: k } : { key: k, ...rangeFor(k) }) }}>
          {opts.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      {value.key === 'custom' && (
        <>
          <input type="date" className="field !w-auto" aria-label="De" value={value.from} max={value.to || undefined} onChange={(e) => onChange({ ...value, from: e.target.value })} />
          <input type="date" className="field !w-auto" aria-label="Até" value={value.to} min={value.from || undefined} onChange={(e) => onChange({ ...value, to: e.target.value })} />
        </>
      )}
    </div>
  )
}
export const defaultPeriod = (k = '30') => ({ key: k, ...rangeFor(k) })

export const Stat = ({ label, value, tone }) => (
  <div className="panel">
    <p className="text-sm text-mudo">{label}</p>
    <p className={`mt-1 font-display text-4xl font-bold italic leading-none ${tone === 'warn' ? 'text-alerta' : 'text-tinta'}`}>{value}</p>
  </div>
)
