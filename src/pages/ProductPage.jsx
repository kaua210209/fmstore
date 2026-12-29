import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Share2, Ruler } from 'lucide-react'
import { Badge, Photo, Price, discountPct } from '../components/ProductCard'
import { ReviewCard } from '../components/CarouselCards'
import { Chip, ColorChip, Stepper, uniqueBy } from '../components/Selectors'
import { Empty, ErrorState, Loading, WhatsAppIcon } from '../components/ui'
import { useToast } from '../components/Toast'
import { useStore } from '../contexts/StoreContext'
import { useCart } from '../contexts/CartContext'
import { available, whatsappLink } from '../lib/format'

export default function ProductPage() {
  const { id } = useParams()
  const { products, categories, reviews, settings, ready, error, refresh } = useStore()
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [sizeId, setSizeId] = useState('')
  const [colorId, setColorId] = useState('')
  const [qty, setQty] = useState(1)
  const [idx, setIdx] = useState(0)
  const strip = useRef(null)
  const product = products?.find((p) => p.id === id)

  const { sizes, colors } = useMemo(() => {
    const vs = (product?.variants || []).filter((v) => v.active)
    return {
      sizes: uniqueBy(vs, (v) => v.size_id).map((v) => v.size).sort((a, b) => a.position - b.position),
      colors: uniqueBy(vs, (v) => v.color_id).map((v) => v.color).sort((a, b) => a.position - b.position),
    }
  }, [product])

  useEffect(() => { setSizeId(sizes.length === 1 ? sizes[0].id : ''); setColorId(colors.length === 1 ? colors[0].id : ''); setQty(1); setIdx(0) }, [id, sizes.length, colors.length]) // eslint-disable-line

  if (error && !ready) return <ErrorState onRetry={refresh} />
  if (!ready) return <Loading />
  if (!product) return <Empty title="Produto não encontrado"><Link to="/produtos" className="btn btn-main mt-3">Ver produtos</Link></Empty>

  const vs = product.variants.filter((v) => v.active)
  const stockFor = (s, c) => vs.some((v) => available(v) > 0 && (!s || v.size_id === s) && (!c || v.color_id === c))
  const selected = vs.find((v) => v.size_id === sizeId && v.color_id === colorId)
  const avail = selected ? available(selected) : 0
  const inCart = selected ? cart.lines.find((l) => l.variantId === selected.id)?.quantity || 0 : 0
  const canAdd = selected && avail > 0
  const maxQty = Math.max(avail - inCart, 0)
  const soldOut = !vs.some((v) => available(v) > 0)
  const url = location.href
  const category = categories.find((c) => c.id === product.category_id)
  const productReviews = reviews.filter((r) => r.product_id === product.id)

  const need = !sizeId && sizes.length > 1 ? 'Escolha o tamanho' : !colorId && colors.length > 1 ? 'Escolha a cor' : null
  let status = need
  if (!need && selected) status = avail <= 0 ? 'Sem estoque nessa combinação' : avail <= (settings.low_stock ?? 3) ? `Últimas ${avail} ${avail === 1 ? 'unidade' : 'unidades'}` : 'Em estoque'
  if (soldOut) status = 'Produto esgotado'

  const add = (then) => {
    if (!canAdd) return toast(need || 'Essa combinação está sem estoque.', 'erro')
    if (qty > maxQty) return toast(maxQty === 0 ? `Você já tem todas as ${avail} unidades disponíveis no carrinho.` : `Só dá para adicionar mais ${maxQty}.`, 'erro')
    cart.add(selected.id, qty)
    if (then) navigate('/checkout')
    else toast('Adicionado ao carrinho')
  }
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: product.name, url })
      else { await navigator.clipboard.writeText(url); toast('Link copiado') }
    } catch { /* cancelado */ }
  }
  const goTo = (i) => { setIdx(i); strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: 'smooth' }) }
  const imgs = product.images

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
      <nav className="mb-5 text-sm text-mudo" aria-label="Você está em">
        <Link to="/produtos" className="hover:text-tinta">Produtos</Link>
        {category && <> / <Link to={`/produtos?categoria=${category.id}`} className="hover:text-tinta">{category.name}</Link></>}
      </nav>
      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <div className="relative">
            <div ref={strip} className="flex snap-x snap-mandatory overflow-x-auto rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
              {(imgs.length ? imgs : [{ id: 'x', url: null }]).map((im, i) => (
                <div key={im.id} className="aspect-[4/5] w-full shrink-0 snap-center bg-painel">
                  <Photo src={im.url} alt={`${product.name} — foto ${i + 1}`} />
                </div>
              ))}
            </div>
            <div className="absolute left-0 top-4 flex flex-col items-start gap-1.5">
              {product.is_new && <Badge>Novidade</Badge>}
              {product.promo_price != null && <Badge tone="white">-{discountPct(product)}%</Badge>}
            </div>
          </div>
          {imgs.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {imgs.map((im, i) => (
                <button key={im.id} onClick={() => goTo(i)} aria-label={`Ver foto ${i + 1}`} aria-current={i === idx} className={`h-20 w-16 shrink-0 overflow-hidden rounded-md border-2 ${i === idx ? 'border-marca' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={im.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <h1 className="display text-4xl text-tinta sm:text-6xl">{product.name}</h1>
          <p className="mt-1 text-sm text-mudo">Código {product.sku}</p>
          <Price product={product} className="mt-4 text-3xl [&_s]:text-lg" />

          {product.description && <p className="mt-5 whitespace-pre-line leading-relaxed text-texto">{product.description}</p>}

          {sizes.length > 0 && (
            <div className="mt-7">
              <h2 className="mb-2.5 font-display text-xl font-bold italic uppercase text-tinta">Tamanho</h2>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => <Chip key={s.id} active={sizeId === s.id} disabled={!stockFor(s.id, colorId)} onClick={() => setSizeId(s.id)}>{s.name}</Chip>)}
              </div>
            </div>
          )}
          {colors.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2.5 font-display text-xl font-bold italic uppercase text-tinta">Cor</h2>
              <div className="flex flex-wrap gap-2">
                {colors.map((c) => <ColorChip key={c.id} color={c} active={colorId === c.id} disabled={!stockFor(sizeId, c.id)} onClick={() => setColorId(c.id)} />)}
              </div>
            </div>
          )}

          {(product.size_guide || product.size_guide_image) && (
            <details className="group mt-6 rounded-lg border border-tinta/10 bg-painel">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 px-4 font-medium text-tinta"><Ruler size={18} /> Guia de medidas</summary>
              <div className="space-y-3 border-t border-tinta/10 p-4">
                {product.size_guide && <p className="whitespace-pre-line text-texto">{product.size_guide}</p>}
                {product.size_guide_image && <img src={product.size_guide_image} alt="Tabela de medidas" loading="lazy" className="w-full rounded-md" />}
              </div>
            </details>
          )}

          <p className={`mt-6 text-sm font-medium ${soldOut || (selected && avail <= 0) ? 'text-alerta' : 'text-texto'}`} aria-live="polite">{status}</p>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Stepper value={qty} max={Math.max(maxQty, 1)} onChange={setQty} />
            <button className="btn btn-main flex-1 basis-40" disabled={soldOut} onClick={() => add(false)}>Adicionar ao carrinho</button>
          </div>
          <button className="btn btn-light mt-3 w-full" disabled={soldOut} onClick={() => add(true)}>Comprar agora</button>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-tinta/10 pt-5">
            <a className="flex min-h-11 items-center gap-2 font-medium text-tinta hover:text-ouro" target="_blank" rel="noreferrer"
              href={whatsappLink(settings.whatsapp, `Oi! Tenho uma dúvida sobre "${product.name}" (${url})`)}>
              <WhatsAppIcon /> Tirar dúvida no WhatsApp
            </a>
            <button className="flex min-h-11 items-center gap-2 font-medium text-tinta hover:text-ouro" onClick={share}><Share2 size={20} /> Compartilhar</button>
          </div>
        </div>
      </div>

      {productReviews.length > 0 && (
        <section className="mt-16">
          <h2 className="display mb-6 text-4xl text-tinta">Quem comprou, falou</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 [&>article]:w-full [&>article]:max-w-none">
            {productReviews.map((r) => <ReviewCard key={r.id} review={r} />)}
          </div>
        </section>
      )}
    </div>
  )
}
