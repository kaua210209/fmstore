// Quais produtos aparecem em cada seção da página inicial.
export function newest(products, limit) {
  return products
    .filter((p) => p.is_new)
    .sort((a, b) => a.new_position - b.new_position || new Date(b.created_at) - new Date(a.created_at))
    .slice(0, limit)
}

export function bestSellers(products, ranking, limit, auto = true) {
  const pinned = products.filter((p) => p.pinned_best).sort((a, b) => a.best_position - b.best_position)
  const out = pinned.slice(0, limit)
  if (auto) {
    for (const id of ranking) {
      if (out.length >= limit) break
      const p = products.find((x) => x.id === id)
      if (p && !out.includes(p)) out.push(p)
    }
  }
  return out
}

export function featuredProducts(products, featured) {
  return featured
    .map((f) => ({ product: products.find((p) => p.id === f.product_id), image: f.image_url }))
    .filter((f) => f.product)
}
