import { useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { Field, Load, Modal, useAsync, useConfirm, Page } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { db, reorder } from '../../services/admin'

function Block({ table, title, singular, withHex }) {
  const s = useAsync(() => db.list(table, 'position'), [table])
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(null)
  const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok); await s.reload(); return true } catch (e) { toast(e.message, 'erro'); return false } }
  const save = async (e) => {
    e.preventDefault()
    const row = { name: edit.name.trim(), ...(withHex ? { hex: edit.hex || null } : {}) }
    const ok = await run(() => (edit.id ? db.update(table, edit.id, row) : db.insert(table, { ...row, position: s.data.length })), 'Salvo')
    if (ok) setEdit(null)
  }
  return (
    <section>
      <div className="mb-3 flex items-center justify-between"><h2 className="display text-3xl text-tinta">{title}</h2>
        <button className="btn btn-dark !min-h-10 !px-4 !text-base" onClick={() => setEdit({ name: '', hex: '#000000' })}><Plus size={16} /> Novo</button></div>
      <Load s={s}>
        {(list) => list.length ? (
          <ul className="space-y-2">
            {list.map((x, i) => (
              <li key={x.id} className="panel flex items-center gap-3 !py-2">
                {withHex && <span className="h-8 w-8 shrink-0 rounded-full border border-tinta/30" style={{ background: x.hex || '#444' }} />}
                <span className="flex-1 font-medium text-tinta">{x.name}</span>
                <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === 0} aria-label="Subir" onClick={() => run(() => reorder(table, list, i, i - 1))}><ArrowUp size={16} /></button>
                <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === list.length - 1} aria-label="Descer" onClick={() => run(() => reorder(table, list, i, i + 1))}><ArrowDown size={16} /></button>
                <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Editar ${x.name}`} onClick={() => setEdit(x)}><Pencil size={16} /></button>
                <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Excluir ${x.name}`} onClick={async () => { if (await confirm({ title: `Excluir ${singular}?`, message: `"${x.name}" será removido. Se algum produto usa, o sistema avisa e não exclui.`, action: 'Excluir' })) run(() => db.remove(table, x.id), 'Excluído') }}><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        ) : <p className="panel text-mudo">Nada cadastrado ainda.</p>}
      </Load>
      {edit && (
        <Modal title={edit.id ? `Editar ${singular}` : `Novo ${singular}`} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome"><input className="field" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            {withHex && <Field label="Cor de exibição"><input type="color" className="h-12 w-24 rounded border border-tinta/15 bg-painel" value={edit.hex || '#000000'} onChange={(e) => setEdit({ ...edit, hex: e.target.value })} /></Field>}
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-dark" onClick={() => setEdit(null)}>Cancelar</button><button className="btn btn-main">Salvar</button></div>
          </form>
        </Modal>
      )}
    </section>
  )
}

export default function Attributes() {
  return (
    <Page title="Tamanhos e cores">
      <div className="grid gap-10 lg:grid-cols-2">
        <Block table="sizes" title="Tamanhos" singular="tamanho" />
        <Block table="colors" title="Cores" singular="cor" withHex />
      </div>
    </Page>
  )
}
