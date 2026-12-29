import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom'
import { BarChart3, Boxes, ClipboardList, ExternalLink, Home, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Package, Settings, Shapes, Tags, X } from 'lucide-react'
import logo from '../assets/logo.webp'
import { useAuth } from '../contexts/AuthContext'

const ITEMS = [
  ['/admin', 'Painel', LayoutDashboard, true],
  ['/admin/pedidos', 'Pedidos', ClipboardList],
  ['/admin/produtos', 'Produtos', Package],
  ['/admin/estoque', 'Estoque', Boxes],
  ['/admin/categorias', 'Categorias', Shapes],
  ['/admin/tamanhos-cores', 'Tamanhos e cores', Tags],
  ['/admin/pagina-inicial', 'Página inicial', Home],
  ['/admin/avaliacoes', 'Avaliações', MessageSquareQuote],
  ['/admin/relatorios', 'Relatórios', BarChart3],
  ['/admin/configuracoes', 'Configurações', Settings, false, true],
]

export default function AdminLayout() {
  const { session, logout, isOwner } = useAuth()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => { document.title = 'Painel · FM Store' }, [])

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Painel">
      {ITEMS.filter((i) => !i[4] || isOwner).map(([to, label, Icon, end]) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 font-medium transition-colors ${isActive ? 'bg-marca text-fundo' : 'text-texto hover:bg-tinta/10'}`}>
          <Icon size={20} /> {label}
        </NavLink>
      ))}
    </nav>
  )
  const foot = (
    <div className="mt-4 space-y-1 border-t border-tinta/10 pt-4 text-sm">
      <Link to="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-texto hover:bg-tinta/10"><ExternalLink size={18} /> Ver a loja</Link>
      <button onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-texto hover:bg-tinta/10"><LogOut size={18} /> Sair</button>
      <p className="truncate px-3 pt-1 text-xs text-mudo">{session.user.email}</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-fundo lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-tinta/10 bg-painel p-4 lg:flex">
        <img src={logo} alt="FM Store" className="mx-auto mb-6 mt-2 h-14" />
        {nav}{foot}
      </aside>
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-tinta/10 bg-fundo px-4 lg:hidden">
        <img src={logo} alt="FM Store" className="h-9" />
        <button className="grid h-11 w-11 place-items-center" onClick={() => setOpen(true)} aria-label="Abrir menu"><Menu /></button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 lg:hidden" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="flex h-full w-72 flex-col bg-painel p-4">
            <button className="mb-2 ml-auto grid h-11 w-11 place-items-center" onClick={() => setOpen(false)} aria-label="Fechar menu"><X /></button>
            {nav}{foot}
          </div>
        </div>
      )}
      <main className="min-w-0"><Outlet /></main>
    </div>
  )
}
