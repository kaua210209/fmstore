import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { Check, Field, ImageInput, Load, Page, Toggle, useAsync } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { db, listProducts, reorder } from '../../services/admin'

const LABEL = {
  destaques: 'Produtos em destaque (carrossel)', categorias: 'Categorias', novidades: 'Novidades', mais_vendidos: 'Mais vendidos',
  campanha: 'Campanha / apresentação da marca', avaliacoes: 'Avaliações dos clientes', contato: 'Contato pelo WhatsApp',
}

function useRun(reload) {
  const toast = useToast()
  return async (fn, ok) => { try { await fn(); if (ok) toast(ok); await reload() } catch (e) { toast(e.message, 'erro') } }
}

function SectionCard({ sec, i, last, onMove, run }) {
  const [open, setOpen] = useState(false)
  const [f, setF] = useState({ title: sec.title, subtitle: sec.subtitle, config: sec.config || {} })
  const cfg = (k, v) => setF((x) => ({ ...x, config: { ...x.config, [k]: v } }))
  return (
    <li className="panel">
      <div className="flex flex-wrap items-center gap-3">
        <Toggle checked={sec.enabled} label={`Mostrar ${LABEL[sec.key]}`} onChange={(v) => run(() => db.update('home_sections', sec.key, { enabled: v }, 'key'))} />
        <span className="min-w-0 flex-1 basis-40 font-semibold text-tinta">{LABEL[sec.key]}</span>
        <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === 0} aria-label="Subir" onClick={() => onMove(i, i - 1)}><ArrowUp size={18} /></button>
        <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={last} aria-label="Descer" onClick={() => onMove(i, i + 1)}><ArrowDown size={18} /></button>
        <button className="btn btn-dark !min-h-10 !px-4 !text-base" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fechar' : 'Editar textos'}</button>
      </div>
      {open && (
        <div className="mt-4 grid gap-4 border-t border-tinta/10 pt-4 sm:grid-cols-2">
          <Field label="Título"><input className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
          <Field label={sec.key === 'campanha' ? 'Texto' : 'Subtítulo (opcional)'}><input className="field" value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></Field>
          {(sec.key === 'novidades' || sec.key === 'mais_vendidos') && (
            <Field label="Quantos produtos mostrar"><input className="field" type="number" min="1" max="48" value={f.config.limit ?? 8} onChange={(e) => cfg('limit', Math.max(1, parseInt(e.target.value, 10) || 1))} /></Field>
          )}
          {sec.key === 'mais_vendidos' && <div className="self-end"><Check checked={f.config.auto !== false} onChange={(v) => cfg('auto', v)}>Completar com os mais vendidos de verdade (vendas confirmadas)</Check></div>}
          {sec.key === 'campanha' && (
            <>
              <ImageInput label="Foto da campanha" folder="campanha" ratio="aspect-video" value={f.config.image_url} onChange={(u) => cfg('image_url', u)} />
              <div className="space-y-4">
                <Field label="Texto do botão"><input className="field" value={f.config.button_label || ''} onChange={(e) => cfg('button_label', e.target.value)} /></Field>
                <Field label="Para onde o botão leva" hint="Ex.: /produtos ou /produtos?categoria=..."><input className="field" value={f.config.button_link || ''} onChange={(e) => cfg('button_link', e.target.value)} /></Field>
              </div>
            </>
          )}
          {sec.key === 'contato' && <Field label="Texto do botão"><input className="field" value={f.config.button_label || ''} onChange={(e) => cfg('button_label', e.target.value)} /></Field>}
          <div className="sm:col-span-2"><button className="btn btn-main" onClick={() => run(() => db.update('home_sections', sec.key, f, 'key'), 'Seção salva')}>Salvar seção</button></div>
        </div>
      )}
    </li>
  )
}

function Manager({ title, hint, rows, products, onAdd, onRemove, onMove, extra }) {
  const [pick, setPick] = useState('')
  const ids = new Set(rows.map((r) => r.id))
  const options = products.filter((p) => !ids.has(p.id))
  return (
    <section className="panel">
      <h3 className="display text-2xl text-tinta">{title}</h3>
      <p className="mb-4 text-sm text-mudo">{hint}</p>
      {rows.length ? (
        <ul className="mb-4 space-y-2">
          {rows.map((r, i) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-linha p-2">
              <span className="h-14 w-11 shrink-0 overflow-hidden rounded bg-fundo">{(r.image || r.product.images[0]?.url) && <img src={r.image || [...r.product.images].sort((a, b) => a.position - b.position)[0].url} alt="" className="h-full w-full object-cover" />}</span>
              <span className="min-w-0 flex-1 basis-32"><b className="block truncate text-tinta">{r.product.name}</b>{!r.product.active && <span className="text-xs text-alerta">Inativo: não aparece na loja</span>}</span>
              {extra && extra(r)}
              <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === 0} aria-label="Subir" onClick={() => onMove(i, i - 1)}><ArrowUp size={16} /></button>
              <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === rows.length - 1} aria-label="Descer" onClick={() => onMove(i, i + 1)}><ArrowDown size={16} /></button>
              <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Remover ${r.product.name}`} onClick={() => onRemove(r)}><Trash2 size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <p className="mb-4 text-mudo">Nenhum produto aqui ainda.</p>}
      <div className="flex gap-2">
        <select className="field" aria-label="Produto para adicionar" value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">Escolha um produto…</option>
          {options.map((p) => <option key={p.id} value={p.id}>{p.name}{p.active ? '' : ' (inativo)'}</option>)}
        </select>
        <button className="btn btn-dark" disabled={!pick} onClick={() => { onAdd(pick); setPick('') }}><Plus size={18} /> Adicionar</button>
      </div>
    </section>
  )
}

export default function HomeAdmin() {
  const s = useAsync(async () => {
    const [sections, featured, products] = await Promise.all([db.list('home_sections', 'position'), db.list('featured_items', 'position'), listProducts()])
    return { sections, featured, products }
  }, [])
  const run = useRun(s.reload)

  return (
    <Page title="Página inicial">
      <Load s={s}>
        {({ sections, featured, products }) => {
          const byId = Object.fromEntries(products.map((p) => [p.id, p]))
          const feat = featured.filter((f) => byId[f.product_id]).map((f) => ({ id: f.product_id, product: byId[f.product_id], image: f.image_url, raw: f }))
          const news = products.filter((p) => p.is_new).sort((a, b) => a.new_position - b.new_position || new Date(b.created_at) - new Date(a.created_at)).map((p) => ({ id: p.id, product: p, raw: p }))
          const pinned = products.filter((p) => p.pinned_best).sort((a, b) => a.best_position - b.best_position).map((p) => ({ id: p.id, product: p, raw: p }))
          return (
            <div className="space-y-8">
              <div>
                <h2 className="display mb-1 text-3xl text-tinta">Seções</h2>
                <p className="mb-4 text-sm text-mudo">Ligue, desligue e mude a ordem das seções da página inicial.</p>
                <ul className="space-y-3">
                  {sections.map((sec, i) => <SectionCard key={sec.key + sec.title + JSON.stringify(sec.config)} sec={sec} i={i} last={i === sections.length - 1} run={run} onMove={(a, b) => run(() => reorder('home_sections', sections, a, b, 'position', 'key'))} />)}
                </ul>
              </div>
              <div className="grid gap-5 xl:grid-cols-2">
                <Manager title="Produtos em destaque" hint="Escolha entre os produtos que já existem. Dá para trocar a foto do card só aqui." rows={feat} products={products}
                  onAdd={(id) => run(() => db.insert('featured_items', { product_id: id, position: feat.length }), 'Adicionado ao carrossel')}
                  onRemove={(r) => run(() => db.remove('featured_items', r.id, 'product_id'), 'Removido do carrossel')}
                  onMove={(a, b) => run(() => reorder('featured_items', feat.map((r) => r.raw), a, b, 'position', 'product_id'))}
                  extra={(r) => <ImageInput label="" folder="destaques" ratio="aspect-[3/4]" value={r.image} onChange={(u) => run(() => db.update('featured_items', r.id, { image_url: u || null }, 'product_id'), 'Imagem do card salva')} />} />
                <div className="space-y-5">
                  <Manager title="Novidades" hint="Produtos marcados como novidade, na ordem em que aparecem." rows={news} products={products}
                    onAdd={(id) => run(() => db.update('products', id, { is_new: true, new_position: news.length }), 'Marcado como novidade')}
                    onRemove={(r) => run(() => db.update('products', r.id, { is_new: false }), 'Novidade removida')}
                    onMove={(a, b) => run(() => reorder('products', news.map((r) => r.raw), a, b, 'new_position'))} />
                  <Manager title="Mais vendidos (fixados)" hint="Estes ficam sempre no topo. O resto vem das vendas confirmadas, se a opção estiver ligada na seção." rows={pinned} products={products}
                    onAdd={(id) => run(() => db.update('products', id, { pinned_best: true, best_position: pinned.length }), 'Produto fixado')}
                    onRemove={(r) => run(() => db.update('products', r.id, { pinned_best: false }), 'Produto solto')}
                    onMove={(a, b) => run(() => reorder('products', pinned.map((r) => r.raw), a, b, 'best_position'))} />
                </div>
              </div>
            </div>
          )
        }}
      </Load>
    </Page>
  )
}
