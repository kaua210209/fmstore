import { Link, useNavigate } from 'react-router-dom'
import { ShoppingBag, Trash2, AlertTriangle } from 'lucide-react'
import { Photo } from '../components/ProductCard'
import { Stepper, uniqueBy } from '../components/Selectors'
import { Empty, Loading } from '../components/ui'
import { useToast } from '../components/Toast'
import { useStore } from '../contexts/StoreContext'
import { useCart } from '../contexts/CartContext'
import { available, finalPrice, money } from '../lib/format'

export function Totals({ subtotal, discount, shipping, total, shippingNote }) {
  const row = 'flex justify-between gap-4'
  return (
    <dl className="space-y-2 text-texto">
      <div className={row}><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
      {discount > 0 && <div className={`${row} text-tinta`}><dt>Desconto</dt><dd>− {money(discount)}</dd></div>}
      <div className={row}><dt>Frete</dt><dd>{shipping == null ? <span className="text-mudo">{shippingNote || 'Calculado no checkout'}</span> : shipping === 0 ? 'Grátis' : money(shipping)}</dd></div>
      <div className={`${row} border-t border-tinta/10 pt-3 font-display text-3xl font-bold italic uppercase text-tinta`}><dt>Total</dt><dd>{money(total)}</dd></div>
    </dl>
  )
}

export default function CartPage() {
  const { ready } = useStore()
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  if (!ready) return <Loading />
  if (!cart.lines.length) {
    return <Empty title="Seu carrinho está vazio" icon={ShoppingBag}><Link to="/produtos" className="btn btn-main mt-3">Ver produtos</Link></Empty>
  }

  const change = (line, patch) => {
    const vs = line.product.variants.filter((v) => v.active)
    const sizeId = patch.sizeId ?? line.variant.size_id
    const colorId = patch.colorId ?? line.variant.color_id
    const target = vs.find((v) => v.size_id === sizeId && v.color_id === colorId)
    if (!target) return toast('Essa combinação de tamanho e cor não existe.', 'erro')
    if (available(target) <= 0) return toast('Essa combinação está sem estoque.', 'erro')
    cart.swap(line.variantId, target.id)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="display mb-8 text-5xl text-tinta sm:text-7xl">Carrinho</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="space-y-4">
          {cart.lines.map((l) => {
            const p = l.product
            const vs = p ? p.variants.filter((v) => v.active) : []
            const sizes = uniqueBy(vs, (v) => v.size_id).map((v) => v.size).sort((a, b) => a.position - b.position)
            const colors = uniqueBy(vs, (v) => v.color_id).map((v) => v.color).sort((a, b) => a.position - b.position)
            const sel = 'rounded-md border border-tinta/15 bg-painel px-2 py-2 text-sm text-tinta min-h-11'
            return (
              <li key={l.variantId} className="panel">
                <div className="flex gap-4">
                  <Link to={p ? `/produto/${p.id}` : '#'} className="h-28 w-24 shrink-0 overflow-hidden rounded-md bg-linha sm:h-32 sm:w-28"><Photo src={p?.images[0]?.url} alt={p?.name || ''} /></Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-medium leading-snug text-tinta">{p ? p.name : 'Produto indisponível'}</h2>
                      <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-mudo hover:bg-tinta/10 hover:text-tinta" onClick={() => cart.remove(l.variantId)} aria-label={`Remover ${p?.name || 'produto'}`}><Trash2 size={18} /></button>
                    </div>
                    {p && l.variant && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        <label><span className="sr-only">Tamanho</span>
                          <select className={sel} value={l.variant.size_id} onChange={(e) => change(l, { sizeId: e.target.value })}>{sizes.map((s) => <option key={s.id} value={s.id}>Tam. {s.name}</option>)}</select></label>
                        <label><span className="sr-only">Cor</span>
                          <select className={sel} value={l.variant.color_id} onChange={(e) => change(l, { colorId: e.target.value })}>{colors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                      </div>
                    )}
                    {p && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <Stepper value={l.quantity} max={Math.max(l.stock, 1)} onChange={(n) => cart.setQty(l.variantId, n)} />
                        <p className="text-right">
                          {p.promo_price != null && <s className="mr-2 text-sm text-mudo">{money(p.price * l.quantity)}</s>}
                          <span className="text-lg font-bold text-tinta">{money(finalPrice(p) * l.quantity)}</span>
                          {l.quantity > 1 && <span className="block text-xs text-mudo">{money(finalPrice(p))} cada</span>}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                {!l.ok && (
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-alerta/10 px-3 py-2.5 text-sm text-tinta" role="alert">
                    <AlertTriangle size={18} className="shrink-0" />
                    <span>{!l.variant ? 'Esse produto não está mais disponível.' : l.stock === 0 ? 'Essa combinação ficou sem estoque.' : `Só temos ${l.stock} ${l.stock === 1 ? 'unidade' : 'unidades'} dessa combinação.`}</span>
                    {l.variant && l.stock > 0 && <button className="font-semibold underline" onClick={() => cart.setQty(l.variantId, l.stock)}>Ajustar para {l.stock}</button>}
                    {(!l.variant || l.stock === 0) && <button className="font-semibold underline" onClick={() => cart.remove(l.variantId)}>Remover</button>}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        <aside className="panel h-fit lg:sticky lg:top-24">
          <Totals subtotal={cart.subtotal} discount={cart.discount} total={cart.total} />
          <button className="btn btn-main mt-6 w-full" disabled={!cart.valid} onClick={() => navigate('/checkout')}>Finalizar compra</button>
          {!cart.valid && <p className="mt-3 text-sm text-alerta">Resolva os avisos nos itens para continuar.</p>}
          <Link to="/produtos" className="mt-4 block text-center text-sm text-texto underline hover:text-tinta">Continuar comprando</Link>
        </aside>
      </div>
    </div>
  )
}
