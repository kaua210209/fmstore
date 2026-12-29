import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import ProductCard from '../components/ProductCard'
import { Chip, ColorChip, uniqueBy } from '../components/Selectors'
import { Empty, ErrorState, Loading } from '../components/ui'
import { useStore } from '../contexts/StoreContext'
import { available, finalPrice } from '../lib/format'

const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Catalog() {
  const { products, categories, salesRank, ready, error, refresh } = useStore()
  const [sp, setSp] = useSearchParams()
  const [open, setOpen] = useState(false)
  const q = sp.get('q') || '', cat = sp.get('categoria') || '', size = sp.get('tamanho') || '', color = sp.get('cor') || ''
  const min = sp.get('min') || '', max = sp.get('max') || '', order = sp.get('ordem') || 'novidades'

  const set = (k, v) => {
    const n = new URLSearchParams(sp)
    if (v === '' || v == null || (k === 'ordem' && v === 'novidades')) n.delete(k)
    else n.set(k, v)
    setSp(n, { replace: true })
  }

  const { sizes, colors } = useMemo(() => {
    const vs = (products || []).flatMap((p) => p.variants).filter((v) => v.active)
    return {
      sizes: uniqueBy(vs, (v) => v.size_id).map((v) => v.size).sort((a, b) => a.position - b.position),
      colors: uniqueBy(vs, (v) => v.color_id).map((v) => v.color).sort((a, b) => a.position - b.position),
    }
  }, [products])

  const list = useMemo(() => {
    if (!products) return []
    const rank = (p) => { const i = salesRank.indexOf(p.id); return i < 0 ? 1e9 : i }
    return products
      .filter((p) => {
        if (q && !norm(p.name).includes(norm(q))) return false
        if (cat && p.category_id !== cat) return false
        const price = finalPrice(p)
        if (min !== '' && price < Number(min)) return false
        if (max !== '' && price > Number(max)) return false
        if (size || color) return p.variants.some((v) => available(v) > 0 && (!size || v.size_id === size) && (!color || v.color_id === color))
        return true
      })
      .sort((a, b) => {
        if (order === 'menor') return finalPrice(a) - finalPrice(b)
        if (order === 'maior') return finalPrice(b) - finalPrice(a)
        if (order === 'vendidos') return rank(a) - rank(b) || new Date(b.created_at) - new Date(a.created_at)
        return Number(b.is_new) - Number(a.is_new) || new Date(b.created_at) - new Date(a.created_at)
      })
  }, [products, salesRank, q, cat, size, color, min, max, order])

  if (error && !ready) return <ErrorState onRetry={refresh} />
  if (!ready) return <Loading />

  const active = [cat, size, color, min, max].filter(Boolean).length
  const title = 'font-display text-xl font-bold italic uppercase text-tinta mb-2.5'
  const filters = (
    <div className="space-y-7">
      {categories.length > 0 && (
        <div>
          <h3 className={title}>Categoria</h3>
          <div className="flex flex-wrap gap-2">
            <Chip active={!cat} onClick={() => set('categoria', '')}>Todas</Chip>
            {categories.map((c) => <Chip key={c.id} active={cat === c.id} onClick={() => set('categoria', cat === c.id ? '' : c.id)}>{c.name}</Chip>)}
          </div>
        </div>
      )}
      {sizes.length > 0 && (
        <div>
          <h3 className={title}>Tamanho</h3>
          <div className="flex flex-wrap gap-2">{sizes.map((s) => <Chip key={s.id} active={size === s.id} onClick={() => set('tamanho', size === s.id ? '' : s.id)}>{s.name}</Chip>)}</div>
        </div>
      )}
      {colors.length > 0 && (
        <div>
          <h3 className={title}>Cor</h3>
          <div className="flex flex-wrap gap-2">{colors.map((c) => <ColorChip key={c.id} color={c} active={color === c.id} onClick={() => set('cor', color === c.id ? '' : c.id)} />)}</div>
        </div>
      )}
      <div>
        <h3 className={title}>Preço</h3>
        <div className="flex items-center gap-2">
          <input className="field" inputMode="decimal" placeholder="De R$" aria-label="Preço mínimo" value={min} onChange={(e) => set('min', e.target.value.replace(/[^\d.]/g, ''))} />
          <span className="text-mudo">–</span>
          <input className="field" inputMode="decimal" placeholder="Até R$" aria-label="Preço máximo" value={max} onChange={(e) => set('max', e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
      </div>
      {active > 0 && <button className="flex items-center gap-1.5 text-sm text-texto underline hover:text-tinta" onClick={() => setSp(q ? { q } : {}, { replace: true })}><X size={16} /> Limpar filtros</button>}
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="display mb-6 text-5xl text-tinta sm:text-7xl">Produtos</h1>
      <div className="mb-8 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-1 basis-60">
          <span className="sr-only">Buscar produto</span>
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mudo" />
          <input className="field pl-10" type="search" placeholder="Buscar pelo nome" value={q} onChange={(e) => set('q', e.target.value)} />
        </label>
        <label>
          <span className="sr-only">Ordenar por</span>
          <select className="field" value={order} onChange={(e) => set('ordem', e.target.value)}>
            <option value="novidades">Novidades</option>
            <option value="vendidos">Mais vendidos</option>
            <option value="menor">Menor preço</option>
            <option value="maior">Maior preço</option>
          </select>
        </label>
        <button className="btn btn-dark lg:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <SlidersHorizontal size={18} /> Filtros{active > 0 && ` (${active})`}
        </button>
      </div>
      <div className="grid gap-10 lg:grid-cols-[250px_1fr]">
        <aside className={`${open ? 'block' : 'hidden'} lg:block`} aria-label="Filtros">
          <div className="panel lg:sticky lg:top-24">{filters}</div>
        </aside>
        <section aria-live="polite">
          <p className="mb-5 text-mudo">{list.length} {list.length === 1 ? 'produto' : 'produtos'}</p>
          {list.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3">
              {list.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          ) : (
            <Empty title={products.length ? 'Nada encontrado' : 'Ainda não há produtos'}>
              {products.length ? 'Tente tirar algum filtro ou buscar por outro nome.' : 'Volte em breve.'}
            </Empty>
          )}
        </section>
      </div>
    </div>
  )
}
