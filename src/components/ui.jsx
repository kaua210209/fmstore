import { Loader2, Star, PackageSearch } from 'lucide-react'

export const Loading = ({ label = 'Carregando…' }) => (
  <div className="grid min-h-[40vh] place-items-center text-mudo" role="status">
    <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={20} /> {label}</span>
  </div>
)

export const Empty = ({ title, children, icon: Icon = PackageSearch }) => (
  <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-16 text-center">
    <Icon size={36} className="text-mudo" />
    <p className="display text-3xl text-tinta">{title}</p>
    {children && <div className="text-mudo">{children}</div>}
  </div>
)

export function ErrorState({ onRetry }) {
  return (
    <Empty title="Não conseguimos carregar a loja">
      <p className="mb-4">Verifique sua conexão e tente de novo.</p>
      <button className="btn btn-main" onClick={onRetry}>Tentar de novo</button>
    </Empty>
  )
}

export const Stars = ({ value, size = 16 }) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`${value} de 5 estrelas`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Star key={i} size={size} className={i <= value ? 'fill-ouro-claro text-ouro' : 'text-linha'} />
    ))}
  </span>
)

export const WhatsAppIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9s-.5-.1-.7.1-.8.9-.9 1.1c-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.8-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5s0-.4 0-.5c-.1-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-2.9-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.200z" />
  </svg>
)

export const Spinner = () => <Loader2 className="animate-spin" size={18} />

export function SectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <span className="h-9 w-2 -skew-x-[18deg] bg-marca sm:h-12" aria-hidden="true" />
          <h2 className="display text-4xl text-tinta sm:text-6xl">{title}</h2>
        </div>
        {subtitle && <p className="mt-2 max-w-xl pl-5 text-mudo">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
