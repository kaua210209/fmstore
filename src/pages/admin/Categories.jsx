import { useState } from 'react'
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react'
import { Check, Field, ImageInput, Load, Modal, Page, Toggle, useAsync, useConfirm } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { db, reorder } from '../../services/admin'

export default function Categories() {
  const s = useAsync(() => db.list('categories', 'position'), [])
  const toast = useToast()
  const confirm = useConfirm()
  const [edit, setEdit] = useState(null)
  const run = async (fn, ok) => { try { await fn(); if (ok) toast(ok); await s.reload(); return true } catch (e) { toast(e.message, 'erro'); return false } }

  const save = async (e) => {
    e.preventDefault()
    const row = { name: edit.name.trim(), description: edit.description?.trim() || null, image_url: edit.image_url || null, active: edit.active }
    if (!row.name) return toast('Informe o nome da categoria.', 'erro')
    const ok = await run(() => (edit.id ? db.update('categories', edit.id, row) : db.insert('categories', { ...row, position: s.data.length })), 'Categoria salva')
    if (ok) setEdit(null)
  }

  return (
    <Page title="Categorias" actions={<button className="btn btn-main" onClick={() => setEdit({ name: '', description: '', image_url: '', active: true })}><Plus size={18} /> Nova categoria</button>}>
      <Load s={s}>
        {(list) => list.length ? (
          <ul className="space-y-3">
            {list.map((c, i) => (
              <li key={c.id} className="panel flex flex-wrap items-center gap-4">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-linha">{c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1 basis-40"><p className="font-semibold text-tinta">{c.name}</p>{c.description && <p className="truncate text-sm text-mudo">{c.description}</p>}</div>
                <Toggle checked={c.active} label={`Ativar ${c.name}`} onChange={(v) => run(() => db.update('categories', c.id, { active: v }))} />
                <div className="flex">
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === 0} aria-label="Subir" onClick={() => run(() => reorder('categories', list, i, i - 1))}><ArrowUp size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10 disabled:opacity-30" disabled={i === list.length - 1} aria-label="Descer" onClick={() => run(() => reorder('categories', list, i, i + 1))}><ArrowDown size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Editar ${c.name}`} onClick={() => setEdit(c)}><Pencil size={18} /></button>
                  <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Excluir ${c.name}`} onClick={async () => { if (await confirm({ title: 'Excluir categoria?', message: `Os produtos de "${c.name}" ficam sem categoria, mas continuam na loja.`, action: 'Excluir' })) run(() => db.remove('categories', c.id), 'Categoria excluída') }}><Trash2 size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="panel text-mudo">Nenhuma categoria ainda. Crie a primeira (ex.: Camisetas).</p>}
      </Load>
      {edit && (
        <Modal title={edit.id ? 'Editar categoria' : 'Nova categoria'} onClose={() => setEdit(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome"><input className="field" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Descrição (opcional)"><textarea className="field" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <ImageInput label="Imagem da categoria" folder="categorias" ratio="aspect-[4/5]" value={edit.image_url} onChange={(url) => setEdit({ ...edit, image_url: url })} />
            <Check checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })}>Ativa (aparece na loja)</Check>
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-dark" onClick={() => setEdit(null)}>Cancelar</button><button className="btn btn-main">Salvar</button></div>
          </form>
        </Modal>
      )}
    </Page>
  )
}
