import { supabase } from '../lib/supabase'

const PRODUCT = '*, images:product_images(id,url,position), variants:product_variants(*, size:sizes(*), color:colors(*))'

function check({ data, error }) {
  if (error) throw error
  return data
}
const shape = (p) => ({ ...p, images: [...(p.images || [])].sort((a, b) => a.position - b.position) })

export async function loadStore() {
  const [settings, sections, categories, products, featured, reviews, zones] = await Promise.all([
    supabase.from('store_settings').select('data').single(),
    supabase.from('home_sections').select('*').order('position'),
    supabase.from('categories').select('*').eq('active', true).order('position').order('name'),
    supabase.from('products').select(PRODUCT).eq('active', true).order('created_at', { ascending: false }),
    supabase.from('featured_items').select('*').order('position'),
    supabase.from('reviews').select('id,customer_name,body,rating,review_date,photo_url,product_id,verified,position').eq('published', true).order('position').order('review_date', { ascending: false }),
    supabase.from('delivery_zones').select('*').eq('active', true).order('position'),
  ])
  const sec = check(sections)
  const best = sec.find((s) => s.key === 'mais_vendidos')
  const ranking = check(await supabase.rpc('best_seller_ids', { p_limit: 100 }))
  return {
    settings: check(settings).data,
    sections: sec,
    categories: check(categories),
    products: check(products).map(shape),
    featured: check(featured),
    reviews: check(reviews),
    zones: check(zones),
    ranking: best?.config.auto === false ? [] : ranking,
    salesRank: ranking,
  }
}

export async function createOrder(payload) {
  return check(await supabase.rpc('create_order', { payload }))
}
export async function getOrder(token) {
  return check(await supabase.rpc('get_order', { p_token: token }))
}

// Mesma regra de frete do banco (o valor final é sempre recalculado no servidor).
export function findZone(zones, addr) {
  const cep = (addr.cep || '').replace(/\D/g, '')
  const rank = { cep: 1, cidade: 2, estado: 3, todos: 4 }
  const norm = (s) => (s || '').trim().toLowerCase()
  return [...zones]
    .filter((z) => {
      const d = z.match_value.replace(/\D/g, '')
      if (z.match_type === 'cep') return d && cep.startsWith(d)
      if (z.match_type === 'cidade') return norm(z.match_value) === norm(addr.city)
      if (z.match_type === 'estado') return norm(z.match_value) === norm(addr.state)
      return true
    })
    .sort((a, b) => rank[a.match_type] - rank[b.match_type] || a.position - b.position)[0]
}
