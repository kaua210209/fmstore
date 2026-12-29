import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Menu, ShoppingBag, X } from 'lucide-react'
import logo from '../assets/logo.webp'
import { useStore } from '../contexts/StoreContext'
import { useCart } from '../contexts/CartContext'
import { NAV } from '../lib/nav'

export const NavItem = ({ item, className, onClick }) =>
  /^https?:/.test(item.to) ? (
    <a href={item.to} className={className} onClick={onClick}>{item.label}</a>
  ) : (
    <Link to={item.to} className={className} onClick={onClick}>{item.label}</Link>
  )

export default function Navbar() {
  const { settings } = useStore()
  const { count } = useCart()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { setOpen(false) }, [pathname])
  const link = 'font-display text-xl font-bold italic uppercase tracking-wide text-texto/85 transition-colors hover:text-tinta'

  return (
    <header className="sticky top-0 z-40 border-b border-tinta/10 bg-fundo/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:h-[72px] sm:px-6">
        <Link to="/" className="shrink-0" aria-label={`${settings?.name || 'FM Store'} — início`}>
          <img src={settings?.logo_url || logo} alt={settings?.name || 'FM Store'} className="h-12 w-auto sm:h-14" />
        </Link>
        <nav className="ml-6 hidden items-center gap-7 lg:flex" aria-label="Principal">
          {NAV.map((n) => <NavItem key={n.to} item={n} className={link} />)}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link to="/carrinho" className="relative grid h-11 w-11 place-items-center rounded-full text-tinta transition hover:bg-tinta/10" aria-label={`Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}`}>
            <ShoppingBag size={24} />
            {count > 0 && <span className="absolute right-0 top-0.5 grid min-h-5 min-w-5 place-items-center rounded-full bg-marca px-1 text-xs font-bold text-fundo">{count}</span>}
          </Link>
          <button className="grid h-11 w-11 place-items-center rounded-full text-tinta hover:bg-tinta/10 lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? 'Fechar menu' : 'Abrir menu'}>
            {open ? <X size={26} /> : <Menu size={26} />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-tinta/10 bg-fundo px-4 pb-4 lg:hidden" aria-label="Principal">
          {NAV.map((n) => <NavItem key={n.to} item={n} onClick={() => setOpen(false)} className={`${link} block border-b border-tinta/8 py-3.5 text-2xl`} />)}
        </nav>
      )}
    </header>
  )
}
