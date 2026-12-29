import { useState } from 'react'
import { ArrowDown, ArrowUp, BadgeCheck, Pencil, Plus, Trash2 } from 'lucide-react'
import { Check, Field, ImageInput, Load, Modal, Page, Toggle, useAsync, useConfirm } from '../../components/admin/ui'
import { Stars } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { db, reorder } from '../../services/admin'
import { supabase } from '../../lib/supabase'
import { date } from '../../lib/format'

const today = () => new Date().toISOString().slice(0, 10)
const blank = { customer_name: '', body: '', rating: 5, review_date: today(), photo_url: '', product_id: '', order_number: '', published: false }

export default function Reviews() {
  const s = useAsync(async () => ({ reviews: await db.list('reviews', 'position'), products: await db.list('products', 'name', 'id,name') }), [])
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(null)
  const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok); await s.reload(); return true } catch (e) { toast(e.message, 'erro'); return false } }

  const save = async (e) => {
    e.preventDefault()
    const n = String(edit.order_number).trim()
    const ok = await run(async () => {
      if (n) {
        const { data } = await supabase.from('orders').select('number').eq('number', Number(n)).maybeSingle()
        if (!data) throw new Error('Não existe pedido com esse número.')
      }
      const row = { customer_name: edit.customer_name.trim(), body: edit.body.trim(), rating: Number(edit.rating), review_date: edit.review_date, photo_url: edit.photo_url || null, product_id: edit.product_id || null, order_number: n ? Number(n) : null, published: edit.published }
      if (edit.id) await db.update('reviews', edit.id, row)
      else await db.insert('reviews', { ...row, position: s.data.reviews.length })
    }, 'Avaliação salva')
    if (ok) setEdit(null)
  }

  return (
    <Page title="Avaliações" actions={<button className="btn btn-main" onClick={() => setEdit(blank)}><Plus size={18} /> Nova avaliação</button>}>
      <p className="mb-5 max-w-2xl text-sm text-mudo">Só aparecem na loja as avaliações publicadas. Cadastre apenas avaliações reais de clientes. Para marcar como compra verificada, informe o número do pedido.</p>
      <Load s={s}>
        {({ reviews, products }) => reviews.length ? (
          <ul className="space-y-3">
            {reviews.map((r, i) => (
              <li key={r.id} className="panel flex flex-wrap items-start gap-4">
                <div className="min-w-0 flex-1 basis-64">
                  <div className="flex flex-wrap items-center gap-2"><b className="text-tinta">{r.customer_name}</b><Stars value={r.rating} size={14} />{r.verified && <span className="flex items-center gap-1 text-xs text-texto"><BadgeCheck size={14} className="text-ouro" /> Pedido #{r.order_number}</span>}</div>
                  <p className="mt-1 line-clamp-3 text-texto">{r.body}</p>
                  <p className="mt-1 text-xs text-mudo">{date(r.review_date)}{r.product_id && ` · ${products.find((p) => p.id === r.product_id)?.name || ''}`}</p>
                </div>
                <div className="flex items-center gap-1">
                  <span className="mr-1 text-sm text-mudo">{r.published ? 'Publicada' : 'Oculta'}</span>
                  <Toggle checked={r.published} label={`Publicar avaliação de ${r.customer_name}`} onChange={(v) => run(() => db.update('reviews', r.id, { published: v }), v ? 'Avaliação publicada' : 'Avaliação oculta')} />
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === 0} aria-label="Subir" onClick={() => run(() => reorder('reviews', reviews, i, i - 1))}><ArrowUp size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === reviews.length - 1} aria-label="Descer" onClick={() => run(() => reorder('reviews', reviews, i, i + 1))}><ArrowDown size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label="Editar" onClick={() => setEdit({ ...r, product_id: r.product_id || '', order_number: r.order_number ?? '', photo_url: r.photo_url || '' })}><Pencil size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label="Excluir" onClick={async () => { if (await confirm({ title: 'Excluir avaliação?', message: `A avaliação de ${r.customer_name} será apagada. Para só tirar da loja, deixe como oculta.`, action: 'Excluir' })) run(() => db.remove('reviews', r.id), 'Avaliação excluída') }}><Trash2 size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="panel text-mudo">Nenhuma avaliação cadastrada. A seção só aparece na loja quando houver avaliações publicadas.</p>}
      </Load>
      {edit && (
        <Modal title={edit.id ? 'Editar avaliação' : 'Nova avaliação'} onClose={() => setEdit(null)} wide>
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome do cliente"><input className="field" required value={edit.customer_name} onChange={(e) => setEdit({ ...edit, customer_name: e.target.value })} /></Field>
            <Field label="Nota"><select className="field" value={edit.rating} onChange={(e) => setEdit({ ...edit, rating: e.target.value })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'estrela' : 'estrelas'}</option>)}</select></Field>
            <Field label="Texto da avaliação" className="sm:col-span-2"><textarea className="field min-h-28" required value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></Field>
            <Field label="Data"><input className="field" type="date" required value={edit.review_date} onChange={(e) => setEdit({ ...edit, review_date: e.target.value })} /></Field>
            <Field label="Produto (opcional)"><select className="field" value={edit.product_id} onChange={(e) => setEdit({ ...edit, product_id: e.target.value })}><option value="">Nenhum</option>{s.data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Nº do pedido (compra verificada)" hint="Opcional. Só aceita pedidos que existem."><input className="field" inputMode="numeric" value={edit.order_number} onChange={(e) => setEdit({ ...edit, order_number: e.target.value.replace(/\D/g, '') })} /></Field>
            <ImageInput label="Foto do cliente (opcional)" folder="avaliacoes" ratio="aspect-square" value={edit.photo_url} onChange={(u) => setEdit({ ...edit, photo_url: u })} />
            <div className="sm:col-span-2"><Check checked={edit.published} onChange={(v) => setEdit({ ...edit, published: v })}>Publicar na loja</Check></div>
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn btn-dark" onClick={() => setEdit(null)}>Cancelar</button><button className="btn btn-main">Salvar</button></div>
          </form>
        </Modal>
      )}
    </Page>
  )
}
