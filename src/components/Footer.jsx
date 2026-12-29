import { Link } from 'react-router-dom'
import { Mail, MapPin, Clock } from 'lucide-react'
import logo from '../assets/logo.webp'
import { NAV } from '../lib/nav'
import { useStore } from '../contexts/StoreContext'
import { WhatsAppIcon } from './ui'
import { whatsappLink } from '../lib/format'
import { NavItem } from './Navbar'

export const Instagram = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></svg>
)
export const Facebook = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 8V6.5c0-.7.3-1 1-1h2V2h-3c-3 0-4.5 1.800-4.5 4.500V8H7v3.500h2.500V22H14V11.500h2.800L17.200 8z" /></svg>
)
export const TikTok = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9a7.3 7.3 0 0 0 4.3 1.4V7.3a4.3 4.3 0 0 1-3.2-1.5z" /></svg>
)

export default function Footer() {
  const { settings: s, categories = [] } = useStore()
  if (!s) return null
  const socials = [
    [s.instagram, 'Instagram', Instagram],
    [s.facebook, 'Facebook', Facebook],
    [s.tiktok, 'TikTok', TikTok],
  ].filter(([u]) => u)
  const col = 'mb-3 font-display text-xl font-bold italic uppercase text-tinta'
  const a = 'block py-1 text-mudo transition-colors hover:text-tinta'
  return (
    <footer id="rodape" className="relative mt-24 overflow-hidden border-t border-tinta/10 bg-painel">
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-10 pt-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <img src={s.logo_url || logo} alt={s.name} className="mb-3 h-16 w-auto" />
          <p className="font-display text-2xl font-bold italic uppercase text-tinta">{s.name}</p>
          {socials.length > 0 && (
            <div className="mt-4 flex gap-2">
              {socials.map(([url, name, Icon]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name} className="grid h-11 w-11 place-items-center rounded-full border border-tinta/20 text-tinta transition hover:border-marca hover:bg-marca hover:text-fundo"><Icon size={20} /></a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3 className={col}>Navegue</h3>
          {NAV.map((n) => <NavItem key={n.to} item={n} className={a} />)}
        </div>
        <div>
          <h3 className={col}>Categorias</h3>
          {categories.map((c) => <Link key={c.id} to={`/produtos?categoria=${c.id}`} className={a}>{c.name}</Link>)}
          {!categories.length && <Link to="/produtos" className={a}>Todos os produtos</Link>}
        </div>
        <div>
          <h3 className={col}>Atendimento</h3>
          <a href={whatsappLink(s.whatsapp, s.whatsapp_message)} target="_blank" rel="noreferrer" className="mb-3 inline-flex items-center gap-2 font-semibold text-tinta hover:text-ouro"><WhatsAppIcon /> Chamar no WhatsApp</a>
          {s.hours && <p className="mb-1.5 flex gap-2 text-mudo"><Clock size={18} className="mt-0.5 shrink-0" /> <span className="whitespace-pre-line">{s.hours}</span></p>}
          {s.email && <a href={`mailto:${s.email}`} className="mb-1.5 flex gap-2 text-mudo hover:text-tinta"><Mail size={18} className="mt-0.5 shrink-0" /> {s.email}</a>}
          {s.address && <p className="flex gap-2 text-mudo"><MapPin size={18} className="mt-0.5 shrink-0" /> <span className="whitespace-pre-line">{s.address}</span></p>}
        </div>
      </div>
      <div className="relative border-t border-tinta/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-5 text-sm text-mudo sm:px-6">
          <p>© {new Date().getFullYear()} {s.name}. Todos os direitos reservados.</p>
          <div className="flex flex-wrap gap-x-5">
            {s.exchange_policy && <Link className="hover:text-tinta" to="/p/trocas">Trocas e devoluções</Link>}
            {s.privacy && <Link className="hover:text-tinta" to="/p/privacidade">Política de privacidade</Link>}
            {s.terms && <Link className="hover:text-tinta" to="/p/termos">Termos de uso</Link>}
            <Link className="hover:text-tinta" to="/admin/login">Área administrativa</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
