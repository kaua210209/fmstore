import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useStore } from './StoreContext'
import { available, finalPrice } from '../lib/format'

const Ctx = createContext(null)
export const useCart = () => useContext(Ctx)
const KEY = 'fm-cart'

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v.filter((l) => l && l.variantId && l.quantity > 0) : []
  } catch { return [] }
}

export function CartProvider({ children }) {
  const { products } = useStore()
  const [items, setItems] = useState(read)
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* sem armazenamento */ }
  }, [items])

  const api = useMemo(() => {
    const lines = items.map((l) => {
      const product = products?.find((p) => p.variants.some((v) => v.id === l.variantId))
      const variant = product?.variants.find((v) => v.id === l.variantId)
      const stock = variant ? available(variant) : 0
      return { ...l, product, variant, stock, ok: !!variant && l.quantity <= stock }
    })
    const valid = lines.filter((l) => l.product)
    const subtotal = valid.reduce((s, l) => s + Number(l.product.price) * l.quantity, 0)
    const total = valid.reduce((s, l) => s + finalPrice(l.product) * l.quantity, 0)
    return {
      lines, subtotal, total, discount: subtotal - total,
      count: items.reduce((s, l) => s + l.quantity, 0),
      valid: lines.length > 0 && lines.every((l) => l.ok),
      add(variantId, quantity) {
        setItems((cur) => cur.some((l) => l.variantId === variantId)
          ? cur.map((l) => (l.variantId === variantId ? { ...l, quantity: l.quantity + quantity } : l))
          : [...cur, { variantId, quantity }])
      },
      setQty(variantId, quantity) { setItems((cur) => cur.map((l) => (l.variantId === variantId ? { ...l, quantity } : l))) },
      swap(from, to) {
        setItems((cur) => {
          const moving = cur.find((l) => l.variantId === from)
          if (!moving || from === to) return cur
          if (cur.some((l) => l.variantId === to)) return cur.filter((l) => l.variantId !== from).map((l) => (l.variantId === to ? { ...l, quantity: l.quantity + moving.quantity } : l))
          return cur.map((l) => (l.variantId === from ? { ...l, variantId: to } : l))
        })
      },
      remove(variantId) { setItems((cur) => cur.filter((l) => l.variantId !== variantId)) },
      clear() { setItems([]) },
    }
  }, [items, products])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
