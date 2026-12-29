import { useParams } from 'react-router-dom'
import { Clock, Mail, MapPin } from 'lucide-react'
import { useStore } from '../contexts/StoreContext'
import { Empty, Loading, WhatsAppIcon } from '../components/ui'
import { Facebook, Instagram, TikTok } from '../components/Footer'
import { whatsappLink } from '../lib/format'

const PAGES = {
  sobre: ['Sobre a loja', 'about'],
  trocas: ['Trocas e devoluções', 'exchange_policy'],
  termos: ['Termos de uso', 'terms'],
  privacidade: ['Política de privacidade', 'privacy'],
}

// A página "Sobre a loja" mostra o texto do dono e os dados reais de contato. Nada é inventado.
function About({ s }) {
  const socials = [[s.instagram, 'Instagram', Instagram], [s.facebook, 'Facebook', Facebook], [s.tiktok, 'TikTok', TikTok]].filter(([u]) => u)
  const row = 'flex gap-3 text-texto'
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="display mb-8 text-5xl text-tinta sm:text-6xl">Sobre a {s.name}</h1>
      {s.about && <div className="mb-10 whitespace-pre-line text-lg leading-relaxed text-texto">{s.about}</div>}
      <div className="panel space-y-4">
        <h2 className="display text-3xl text-tinta">Fale com a gente</h2>
        {s.address && <p className={row}><MapPin size={20} className="mt-0.5 shrink-0 text-ouro" /> <span className="whitespace-pre-line">{s.address}</span></p>}
        {s.hours && <p className={row}><Clock size={20} className="mt-0.5 shrink-0 text-ouro" /> <span className="whitespace-pre-line">{s.hours}</span></p>}
        {s.email && <a href={`mailto:${s.email}`} className={`${row} hover:text-ouro`}><Mail size={20} className="mt-0.5 shrink-0 text-ouro" /> {s.email}</a>}
        <a href={whatsappLink(s.whatsapp, s.whatsapp_message)} target="_blank" rel="noreferrer" className="btn btn-main"><WhatsAppIcon size={20} /> Chamar no WhatsApp</a>
        {socials.length > 0 && (
          <div className="flex gap-2 pt-1">
            {socials.map(([url, name, Icon]) => <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name} className="grid h-11 w-11 place-items-center rounded-full border border-tinta/20 text-tinta transition hover:border-marca hover:bg-marca hover:text-fundo"><Icon size={20} /></a>)}
          </div>
        )}
      </div>
    </article>
  )
}

export default function InfoPage() {
  const { key } = useParams()
  const { settings, ready } = useStore()
  if (!ready) return <Loading />
  const page = PAGES[key]
  if (key === 'sobre') return <About s={settings} />
  const text = page && settings[page[1]]
  if (!text) return <Empty title={page ? page[0] : 'Página não encontrada'}>Ainda não há conteúdo publicado aqui.</Empty>
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="display mb-8 text-5xl text-tinta sm:text-6xl">{page[0]}</h1>
      <div className="whitespace-pre-line text-lg leading-relaxed text-texto">{text}</div>
    </article>
  )
}
