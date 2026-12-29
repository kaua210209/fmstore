import { supabase } from '../lib/supabase'
import { optimize } from '../lib/image'

function check({ data, error }) {
  if (error) {
    if (error.code === '23505') throw new Error('Já existe um cadastro com esse nome ou código.')
    if (error.code === '23503') throw new Error('Esse item está sendo usado por outro cadastro e não pode ser excluído.')
    if (error.code === '23514') throw new Error('Confira os valores: o preço promocional precisa ser menor que o preço original e nada pode ser negativo.')
    if (error.code === '42501') throw new Error('Você não tem permissão para fazer isso.')
    throw new Error(error.message)
  }
  return data
}

export const db = {
  list: async (table, order = 'position', select = '*', asc = true) => check(await supabase.from(table).select(select).order(order, { ascending: asc })),
  insert: async (table, row) => check(await supabase.from(table).insert(row).select().single()),
  update: async (table, id, patch, key = 'id') => {
    const rows = check(await supabase.from(table).update(patch).eq(key, id).select())
    if (!rows.length) throw new Error('Você não tem permissão para fazer isso.')
    return rows[0]
  },
  remove: async (table, id, key = 'id') => {
    const rows = check(await supabase.from(table).delete().eq(key, id).select())
    if (!rows.length) throw new Error('Você não tem permissão para fazer isso.')
  },
}

export async function upload(file, folder) {
  const blob = await optimize(file)
  const path = `${folder}/${crypto.randomUUID()}.webp`
  check(await supabase.storage.from('santa').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
  return supabase.storage.from('santa').getPublicUrl(path).data.publicUrl
}

export const rpc = async (fn, args) => check(await supabase.rpc(fn, args))

const PRODUCT = '*, category:categories(name), images:product_images(*), variants:product_variants(*, size:sizes(*), color:colors(*))'
export async function listProducts() {
  return check(await supabase.from('products').select(PRODUCT).order('created_at', { ascending: false }))
}
export async function getProduct(id) {
  return check(await supabase.from('products').select(PRODUCT).eq('id', id).single())
}

// Salva produto + fotos + variações. Estoque só muda via admin_move_stock, pra ficar no histórico.
export async function saveProduct(id, fields, images, variants) {
  const p = id ? await db.update('products', id, fields) : await db.insert('products', fields)
  const before = id ? await getProduct(id) : { images: [], variants: [] }

  for (const old of before.images) if (!images.some((i) => i.id === old.id)) await db.remove('product_images', old.id)
  for (const [position, img] of images.entries()) {
    if (img.id) await db.update('product_images', img.id, { position })
    else await db.insert('product_images', { product_id: p.id, url: img.url, position })
  }

  for (const old of before.variants) {
    if (variants.some((v) => v.id === old.id)) continue
    if (old.reserved > 0) throw new Error(`A variação ${old.size.name} / ${old.color.name} tem unidades reservadas em pedidos e não pode ser excluída. Desative ela.`)
    await db.remove('product_variants', old.id)
  }
  for (const v of variants) {
    const target = Number(v.stock) || 0
    let vid = v.id, current = 0
    if (vid) {
      const old = before.variants.find((x) => x.id === vid)
      current = old.stock
      if (old.active !== v.active) await db.update('product_variants', vid, { active: v.active })
      if (v.stock === v.initial) continue
    } else {
      vid = (await db.insert('product_variants', { product_id: p.id, size_id: v.size_id, color_id: v.color_id, active: v.active })).id
    }
    if (target !== current) await rpc('admin_move_stock', { p_variant: vid, p_kind: 'ajuste', p_qty: target, p_reason: v.id ? 'Ajuste no cadastro do produto' : 'Estoque inicial' })
  }
  return p
}

export async function duplicateProduct(p) {
  const copy = await db.insert('products', {
    name: p.name + ' (cópia)', sku: p.sku + '-COPIA-' + Date.now().toString(36).toUpperCase(),
    description: p.description, category_id: p.category_id, price: p.price, promo_price: p.promo_price,
    size_guide: p.size_guide, size_guide_image: p.size_guide_image, active: false,
  })
  for (const i of p.images) await db.insert('product_images', { product_id: copy.id, url: i.url, position: i.position })
  for (const v of p.variants) await db.insert('product_variants', { product_id: copy.id, size_id: v.size_id, color_id: v.color_id, active: v.active })
  return copy
}

export async function loadOrders(from, to) {
  let out = [], page = 0
  for (;;) {
    let q = supabase.from('orders').select('*, items:order_items(*)').order('created_at', { ascending: false }).order('id').range(page * 1000, page * 1000 + 999)
    if (from) q = q.gte('created_at', new Date(from + 'T00:00:00').toISOString())
    if (to) q = q.lte('created_at', new Date(to + 'T23:59:59.999').toISOString())
    const rows = check(await q)
    out = out.concat(rows)
    if (rows.length < 1000) return out
    page++
  }
}

export async function getOrderFull(id) {
  return check(await supabase.from('orders')
    .select('*, items:order_items(*), delivery:deliveries(*), payment:payments(*), events:order_events(*), notes:order_notes(*)')
    .eq('id', id).single())
}

// Regra de venda: pagamento confirmado e pedido não cancelado.
export const isSale = (o) => o.payment_status === 'confirmado' && o.status !== 'cancelado'

export async function countRows(table, filter) {
  let q = supabase.from(table).select('id', { count: 'exact', head: true })
  if (filter) q = filter(q)
  const { count, error } = await q
  if (error) throw error
  return count
}

export async function recentMovements(limit = 300) {
  return check(await supabase.from('stock_movements').select('*').order('created_at', { ascending: false }).limit(limit))
}

// Reordena uma lista gravando a nova posição só nos itens que mudaram.
export async function reorder(table, list, from, to, field = 'position', key = 'id') {
  if (to < 0 || to >= list.length) return
  const next = [...list]
  next.splice(to, 0, next.splice(from, 1)[0])
  await Promise.all(next.map((x, i) => (x[field] !== i ? db.update(table, x[key], { [field]: i }, key) : null)))
}

export const getSettings = async () => check(await supabase.from('store_settings').select('data').single()).data
export const saveSettings = (data) => db.update('store_settings', 1, { data })
