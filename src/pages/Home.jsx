import { Link } from 'react-router-dom'
import DragCarousel from '../components/DragCarousel'
import ProductCard from '../components/ProductCard'
import { FeaturedCard, ReviewCard, CategoryCard } from '../components/CarouselCards'
import { Empty, ErrorState, Loading, SectionTitle, WhatsAppIcon } from '../components/ui'
import { useStore } from '../contexts/StoreContext'
import { whatsappLink } from '../lib/format'
import { bestSellers, featuredProducts, newest } from '../lib/selectors'

const wrap = 'mx-auto max-w-7xl px-4 sm:px-6'
const gridCls = 'grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4'

function Destaques({ sec, products, featured }) {
  const items = featuredProducts(products, featured)
  return (
    <section id="destaques" className="pb-6 pt-10 sm:pt-16">
      <div>
        <div className={wrap}><SectionTitle title={sec.title || 'Produtos em destaque'} subtitle={sec.subtitle} /></div>
        {items.length ? (
          <DragCarousel label={sec.title || 'Produtos em destaque'} gap={18}>
            {items.map((f) => <FeaturedCard key={f.product.id} product={f.product} image={f.image} />)}
          </DragCarousel>
        ) : (
          <Empty title="Os destaques chegam em breve">
            <Link to="/produtos" className="btn btn-main mt-2">Ver todos os produtos</Link>
          </Empty>
        )}
      </div>
    </section>
  )
}

function Categorias({ sec, categories }) {
  if (!categories.length) return null
  return (
    <section id="categorias" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
      <SectionTitle title={sec.title || 'Categorias'} subtitle={sec.subtitle} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {categories.map((c) => <CategoryCard key={c.id} category={c} />)}
      </div>
    </section>
  )
}

function Grid({ id, sec, list, fallbackTitle }) {
  if (!list.length) return null
  return (
    <section id={id} className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
      <SectionTitle
        title={sec.title || fallbackTitle}
        subtitle={sec.subtitle}
        action={<Link to="/produtos" className="hidden shrink-0 font-display text-xl font-bold italic uppercase text-texto hover:text-ouro sm:block">Ver todos</Link>}
      />
      <div className={gridCls}>{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  )
}

function Campanha({ sec }) {
  const c = sec.config || {}
  if (!c.image_url && !sec.title) return null
  return (
    <section id="campanha" className="my-10 scroll-mt-24 sm:my-16">
      <div className="relative isolate min-h-[420px] overflow-hidden sm:min-h-[520px]">
        {c.image_url && <img src={c.image_url} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />
        <div className="absolute bottom-0 right-[12%] -z-10 h-full w-16 -skew-x-[18deg] bg-ouro-claro/70" aria-hidden="true" />
        <div className={`${wrap} flex min-h-[420px] items-end pb-12 sm:min-h-[520px] sm:pb-16`}>
          <div className="max-w-xl">
            {sec.title && <h2 className="display text-5xl text-white sm:text-7xl">{sec.title}</h2>}
            {sec.subtitle && <p className="mt-4 max-w-md text-lg text-white/90">{sec.subtitle}</p>}
            {c.button_label && <Link to={c.button_link || '/produtos'} className="btn btn-main mt-6">{c.button_label}</Link>}
          </div>
        </div>
      </div>
    </section>
  )
}

function Avaliacoes({ sec, reviews, products }) {
  if (!reviews.length) return null
  return (
    <section id="avaliacoes" className="scroll-mt-24 py-14 sm:py-20">
      <div className={wrap}><SectionTitle title={sec.title || 'O que falam da FM Store'} subtitle={sec.subtitle} /></div>
      <DragCarousel label="Avaliações de clientes" gap={16}>
        {reviews.map((r) => {
          const p = products.find((x) => x.id === r.product_id)
          return <ReviewCard key={r.id} review={r} productName={p?.name} productId={p?.id} />
        })}
      </DragCarousel>
    </section>
  )
}

function Contato({ sec, settings }) {
  return (
    <section id="contato" className={`${wrap} scroll-mt-24 py-14 sm:py-20`}>
      <div className="relative overflow-hidden rounded-2xl border border-tinta/10 bg-painel px-6 py-12 text-center sm:px-12 sm:py-16">
        <div className="absolute -left-10 top-0 h-full w-24 -skew-x-[18deg] bg-ouro-claro/20" aria-hidden="true" />
        <div className="absolute -right-6 top-0 h-full w-10 -skew-x-[18deg] bg-ouro-claro/35" aria-hidden="true" />
        <div className="relative">
          <h2 className="display text-5xl text-tinta sm:text-7xl">{sec.title || 'Fala com a FM Store'}</h2>
          {sec.subtitle && <p className="mx-auto mt-3 max-w-lg text-lg text-texto">{sec.subtitle}</p>}
          <a href={whatsappLink(settings.whatsapp, settings.whatsapp_message)} target="_blank" rel="noreferrer" className="btn btn-main mt-7 text-xl">
            <WhatsAppIcon size={22} /> {sec.config?.button_label || 'Chamar no WhatsApp'}
          </a>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const s = useStore()
  if (s.error && !s.ready) return <ErrorState onRetry={s.refresh} />
  if (!s.ready) return <Loading />
  const { sections, products, categories, featured, reviews, ranking, settings } = s
  return (
    <>
      {sections.filter((x) => x.enabled).map((sec) => {
        const lim = sec.config?.limit || 8
        switch (sec.key) {
          case 'destaques': return <Destaques key={sec.key} sec={sec} products={products} featured={featured} />
          case 'categorias': return <Categorias key={sec.key} sec={sec} categories={categories} />
          case 'novidades': return <Grid key={sec.key} id="novidades" sec={sec} fallbackTitle="Novidades" list={newest(products, lim)} />
          case 'mais_vendidos': return <Grid key={sec.key} id="mais-vendidos" sec={sec} fallbackTitle="Mais vendidos" list={bestSellers(products, ranking, lim, sec.config?.auto !== false)} />
          case 'campanha': return <Campanha key={sec.key} sec={sec} />
          case 'avaliacoes': return <Avaliacoes key={sec.key} sec={sec} reviews={reviews} products={products} />
          case 'contato': return <Contato key={sec.key} sec={sec} settings={settings} />
          default: return null
        }
      })}
    </>
  )
}
