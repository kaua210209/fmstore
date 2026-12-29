import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from 'lucide-react'
import { Check, Field, ImageInput, Load, Page, Table, Td, Th, Toggle, useAsync } from '../../components/admin/ui'
import { Chip } from '../../components/Selectors'
import { useToast } from '../../components/Toast'
import { db, getProduct, saveProduct, upload } from '../../services/admin'

const blank = { name: '', sku: '', description: '', category_id: '', price: '', promo_price: '', active: true, is_new: true, pinned_best: false, size_guide: '', size_guide_image: '' }

function NewAttr({ kind, label, placeholder, onAdd }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [hex, setHex] = useState('#111111')
  const [busy, setBusy] = useState(false)
  const go = async () => {
    if (!name.trim()) return
    setBusy(true)
    const ok = await onAdd(name.trim(), kind === 'color' ? hex : undefined)
    setBusy(false)
    if (ok) { setName(''); setOpen(false) }
  }
  if (!open) return <button type="button" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ouro underline" onClick={() => setOpen(true)}><Plus size={16} /> {label}</button>
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input className="field !w-44" autoFocus aria-label={label} placeholder={placeholder} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go() } }} />
      {kind === 'color' && <input type="color" aria-label="Cor" className="h-11 w-14 cursor-pointer rounded-md border border-tinta/20 bg-white p-1" value={hex} onChange={(e) => setHex(e.target.value)} />}
      <button type="button" className="btn btn-main !min-h-11 !px-4 !text-base" disabled={busy || !name.trim()} onClick={go}>{busy && <Loader2 className="animate-spin" size={16} />} Adicionar</button>
      <button type="button" className="min-h-11 px-2 text-sm text-mudo underline" onClick={() => setOpen(false)}>Cancelar</button>
    </div>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { hash } = useLocation()
  const toast = useToast()
  const s = useAsync(async () => {
    const [cats, sizes, colors, product, featured] = await Promise.all([
      db.list('categories', 'position'), db.list('sizes'), db.list('colors'),
      id ? getProduct(id) : null,
      id ? db.list('featured_items', 'position') : [],
    ])
    return { cats, sizes, colors, product, featured: featured.some((f) => f.product_id === id) }
  }, [id])

  const [f, setF] = useState(blank)
  const [images, setImages] = useState([])
  const [variants, setVariants] = useState([])
  const [featured, setFeatured] = useState(false)
  const [busy, setBusy] = useState(false)
  const [upping, setUpping] = useState(false)
  const [extra, setExtra] = useState({ sizes: [], colors: [] })
  const [bulk, setBulk] = useState('')
  // Tamanhos e cores marcados ficam guardados à parte: assim o chip já fica marcado mesmo antes de existir a combinação.
  const [usedSizes, setUsedSizes] = useState(new Set())
  const [usedColors, setUsedColors] = useState(new Set())

  useEffect(() => {
    const d = s.data
    if (!d) return
    if (d.product) {
      const p = d.product
      setF({ ...blank, ...p, category_id: p.category_id || '', price: p.price, promo_price: p.promo_price ?? '', description: p.description || '', size_guide: p.size_guide || '', size_guide_image: p.size_guide_image || '' })
      setImages([...p.images].sort((a, b) => a.position - b.position))
      setVariants(p.variants.map((v) => ({ id: v.id, size_id: v.size_id, color_id: v.color_id, stock: v.stock, initial: v.stock, reserved: v.reserved, active: v.active })))
      setUsedSizes(new Set(p.variants.map((v) => v.size_id)))
      setUsedColors(new Set(p.variants.map((v) => v.color_id)))
    }
    setFeatured(d.featured)
    if (hash === '#estoque') setTimeout(() => document.getElementById('estoque')?.scrollIntoView({ block: 'start' }), 60)
  }, [s.data]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const rebuild = (sizeIds, colorIds) => {
    setUsedSizes(sizeIds); setUsedColors(colorIds)
    setVariants((cur) => {
    const keep = cur.filter((v) => sizeIds.has(v.size_id) && colorIds.has(v.color_id))
    const add = []
    for (const sz of sizeIds) for (const c of colorIds) if (!keep.some((v) => v.size_id === sz && v.color_id === c)) add.push({ size_id: sz, color_id: c, stock: 0, initial: 0, reserved: 0, active: true })
    return [...keep, ...add]
    })
  }
  const toggle = (set_, key, idv) => {
    const sizes = new Set(usedSizes), colors = new Set(usedColors)
    const target = key === 'size' ? sizes : colors
    target.has(idv) ? target.delete(idv) : target.add(idv)
    rebuild(sizes, colors)
  }

  // Cria um tamanho ou uma cor novos sem sair do produto e já marca para este produto.
  // Não recarrega a tela: o que você já digitou no formulário continua lá.
  const addAttr = async (table, row) => {
    const list = table === 'sizes' ? [...s.data.sizes, ...extra.sizes] : [...s.data.colors, ...extra.colors]
    try {
      const made = await db.insert(table, { ...row, position: list.length + 1 })
      setExtra((e) => ({ ...e, [table]: [...e[table], made] }))
      const sizes = new Set(usedSizes), colors = new Set(usedColors)
      ;(table === 'sizes' ? sizes : colors).add(made.id)
      rebuild(sizes, colors)
      return true
    } catch (err) { toast(err.message, 'erro'); return false }
  }

  const addPhotos = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    setUpping(true)
    try {
      for (const file of files) { const url = await upload(file, 'produtos'); setImages((cur) => [...cur, { url, key: crypto.randomUUID() }]) }
    } catch (err) { toast(err.message, 'erro') } finally { setUpping(false) }
  }
  const move = (i, d) => setImages((cur) => { const n = [...cur]; const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n })

  const submit = async (e) => {
    e.preventDefault()
    const price = Number(String(f.price).replace(',', '.'))
    const promo = f.promo_price === '' ? null : Number(String(f.promo_price).replace(',', '.'))
    if (!f.name.trim() || !f.sku.trim()) return toast('Preencha o nome e o código (SKU).', 'erro')
    if (!(price > 0)) return toast('Informe o preço do produto.', 'erro')
    if (promo != null && !(promo > 0 && promo < price)) return toast('O preço promocional precisa ser menor que o preço original.', 'erro')
    setBusy(true)
    try {
      const fields = {
        name: f.name.trim(), sku: f.sku.trim(), description: f.description.trim() || null, category_id: f.category_id || null,
        price, promo_price: promo, active: f.active, is_new: f.is_new, pinned_best: f.pinned_best,
        size_guide: f.size_guide.trim() || null, size_guide_image: f.size_guide_image || null,
      }
      const p = await saveProduct(id, fields, images, variants.map((v) => ({ ...v, stock: Math.max(0, parseInt(v.stock, 10) || 0) })))
      const was = s.data.featured
      if (featured && !was) await db.insert('featured_items', { product_id: p.id, position: 9999 })
      if (!featured && was) await db.remove('featured_items', p.id, 'product_id')
      toast('Produto salvo')
      navigate('/admin/produtos')
    } catch (err) { toast(err.message, 'erro'); setBusy(false) }
  }

  return (
    <Page title={id ? 'Editar produto' : 'Novo produto'} actions={<Link to="/admin/produtos" className="btn btn-dark">Voltar</Link>}>
      <Load s={s}>
        {({ cats, sizes, colors }) => {
          const allSizes = [...sizes, ...extra.sizes], allColors = [...colors, ...extra.colors]
          return (
          <form onSubmit={submit} className="space-y-6">
            <section className="panel grid gap-4 sm:grid-cols-2">
              <Field label="Nome" className="sm:col-span-2"><input className="field" required value={f.name} onChange={set('name')} /></Field>
              <Field label="Código (SKU)" hint="Único para cada produto"><input className="field" required value={f.sku} onChange={set('sku')} /></Field>
              <Field label="Categoria"><select className="field" value={f.category_id} onChange={set('category_id')}><option value="">Sem categoria</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? '' : ' (inativa)'}</option>)}</select></Field>
              <Field label="Preço original (R$)"><input className="field" inputMode="decimal" required value={f.price} onChange={set('price')} /></Field>
              <Field label="Preço promocional (R$)" hint="Deixe vazio se não estiver em promoção"><input className="field" inputMode="decimal" value={f.promo_price} onChange={set('promo_price')} /></Field>
              <Field label="Descrição" className="sm:col-span-2"><textarea className="field min-h-28" value={f.description} onChange={set('description')} /></Field>
            </section>

            <section className="panel">
              <h2 className="display mb-3 text-2xl text-tinta">Fotos</h2>
              <p className="mb-3 text-sm text-mudo">A primeira foto é a capa. Use as setas para mudar a ordem.</p>
              <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {images.map((im, i) => (
                  <li key={im.id || im.key} className="overflow-hidden rounded-lg border border-tinta/10 bg-linha">
                    <div className="aspect-[3/4]"><img src={im.url} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" /></div>
                    <div className="flex items-center justify-between p-1">
                      <button type="button" className="grid h-10 w-10 place-items-center disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Mover para antes"><ArrowUp size={16} className="-rotate-90" /></button>
                      <button type="button" className="grid h-10 w-10 place-items-center text-mudo hover:text-tinta" onClick={() => setImages((c) => c.filter((x) => x !== im))} aria-label="Remover foto"><Trash2 size={16} /></button>
                      <button type="button" className="grid h-10 w-10 place-items-center disabled:opacity-30" disabled={i === images.length - 1} onClick={() => move(i, 1)} aria-label="Mover para depois"><ArrowDown size={16} className="-rotate-90" /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <label className="btn btn-dark cursor-pointer">{upping ? <Loader2 className="animate-spin" size={18} /> : <ImagePlus size={18} />} Adicionar fotos<input type="file" accept="image/*" multiple className="sr-only" onChange={addPhotos} disabled={upping} /></label>
            </section>

            <section className="panel" id="estoque">
              <h2 className="display mb-1 text-2xl text-tinta">Tamanhos, cores e estoque</h2>
              <p className="mb-5 text-sm text-mudo">É aqui que você coloca a quantidade que tem de cada peça. Siga os 3 passos.</p>

              <h3 className="mb-2 font-semibold text-tinta">1. Marque os tamanhos deste produto</h3>
              <div className="mb-2 flex flex-wrap gap-2">{allSizes.map((x) => <Chip key={x.id} active={usedSizes.has(x.id)} onClick={() => toggle(0, 'size', x.id)}>{x.name}</Chip>)}</div>
              <NewAttr kind="size" label="Novo tamanho" placeholder="Ex.: 38" onAdd={(name) => addAttr('sizes', { name })} />

              <h3 className="mb-2 mt-6 font-semibold text-tinta">2. Marque as cores deste produto</h3>
              <div className="mb-2 flex flex-wrap gap-2">{allColors.map((x) => <Chip key={x.id} active={usedColors.has(x.id)} onClick={() => toggle(0, 'color', x.id)}>{x.name}</Chip>)}</div>
              <NewAttr kind="color" label="Nova cor" placeholder="Ex.: Azul" onAdd={(name, hex) => addAttr('colors', { name, hex })} />

              <h3 className="mb-2 mt-6 font-semibold text-tinta">3. Digite o estoque de cada combinação</h3>
              {variants.length === 0 ? (
                <p className="rounded-lg bg-fundo px-4 py-3 text-sm text-mudo">Marque pelo menos um tamanho e uma cor. A tabela para digitar o estoque aparece aqui.</p>
              ) : (
                <>
                  <div className="mb-3 flex flex-wrap items-end gap-2">
                    <label className="text-sm text-mudo">Mesma quantidade para todos
                      <input className="field mt-1 !w-28" type="number" min="0" inputMode="numeric" value={bulk} onChange={(e) => setBulk(e.target.value)} />
                    </label>
                    <button type="button" className="btn btn-dark !min-h-11 !px-4 !text-base" disabled={bulk === ''} onClick={() => setVariants((c) => c.map((x) => ({ ...x, stock: bulk })))}>Aplicar a todos</button>
                  </div>
                  <Table>
                    <thead><tr><Th>Tamanho</Th><Th>Cor</Th><Th>Estoque</Th><Th>Reservado</Th><Th>À venda</Th></tr></thead>
                    <tbody>
                      {variants.map((v, i) => (
                        <tr key={`${v.size_id}-${v.color_id}`}>
                          <Td>{allSizes.find((x) => x.id === v.size_id)?.name}</Td>
                          <Td>{allColors.find((x) => x.id === v.color_id)?.name}</Td>
                          <Td><input className="field !w-24" type="number" min="0" inputMode="numeric" aria-label={`Estoque ${allSizes.find((x) => x.id === v.size_id)?.name} ${allColors.find((x) => x.id === v.color_id)?.name}`} value={v.stock} onChange={(e) => setVariants((c) => c.map((x, k) => (k === i ? { ...x, stock: e.target.value } : x)))} /></Td>
                          <Td>{v.reserved || 0}</Td>
                          <Td><Toggle checked={v.active} label="À venda" onChange={(a) => setVariants((c) => c.map((x, k) => (k === i ? { ...x, active: a } : x)))} /></Td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  <p className="mt-3 text-xs text-mudo">Clique em "Salvar produto" no fim da página para gravar. Mudanças de estoque ficam no histórico, com o motivo "Ajuste no cadastro do produto".</p>
                </>
              )}
            </section>

            <section className="panel grid gap-4 sm:grid-cols-2">
              <Field label="Guia de medidas (texto)" className="sm:col-span-2"><textarea className="field min-h-24" placeholder="Ex.: P — largura 50 cm, comprimento 70 cm" value={f.size_guide} onChange={set('size_guide')} /></Field>
              <ImageInput label="Guia de medidas (imagem)" folder="medidas" value={f.size_guide_image} onChange={(url) => setF((x) => ({ ...x, size_guide_image: url }))} />
            </section>

            <section className="panel">
              <h2 className="display mb-2 text-2xl text-tinta">Na loja</h2>
              <div className="grid gap-x-8 sm:grid-cols-2">
                <Check checked={f.active} onChange={(v) => setF((x) => ({ ...x, active: v }))}>Ativo (aparece na loja)</Check>
                <Check checked={f.is_new} onChange={(v) => setF((x) => ({ ...x, is_new: v }))}>Novidade</Check>
                <Check checked={featured} onChange={setFeatured}>Em destaque (carrossel da página inicial)</Check>
                <Check checked={f.pinned_best} onChange={(v) => setF((x) => ({ ...x, pinned_best: v }))}>Fixar em "Mais vendidos"</Check>
              </div>
            </section>

            <div className="flex justify-end gap-3">
              <Link to="/admin/produtos" className="btn btn-dark">Cancelar</Link>
              <button className="btn btn-main" disabled={busy}>{busy && <Loader2 className="animate-spin" size={18} />} Salvar produto</button>
            </div>
          </form>
          )
        }}
      </Load>
    </Page>
  )
}
