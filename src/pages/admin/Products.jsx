import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Load, Page, Table, Td, Th, Toggle, useAsync, useConfirm } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { db, duplicateProduct, listProducts } from '../../services/admin'
import { available, money } from '../../lib/format'

export default function Products() {
  const s = useAsync(listProducts, [])
  const toast = useToast()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [show, setShow] = useState('todos')

  const run = async (fn, ok) => { try { await fn(); toast(ok); s.reload() } catch (e) { toast(e.message, 'erro') } }

  return (
    <Page title="Produtos" actions={<Link to="/admin/produtos/novo" className="btn btn-main"><Plus size={18} /> Novo produto</Link>}>
      <Load s={s}>
        {(products) => {
          const cats = [...new Map(products.filter((p) => p.category).map((p) => [p.category_id, p.category.name]))]
          const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
          const list = products.filter((p) =>
            (!q || norm(p.name + ' ' + p.sku).includes(norm(q))) && (!cat || p.category_id === cat) &&
            (show === 'todos' || (show === 'ativos' ? p.active : !p.active)))
          return (
            <>
              <div className="mb-4 flex flex-wrap gap-3">
                <label className="relative min-w-0 flex-1 basis-56"><span className="sr-only">Buscar</span>
                  <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mudo" />
                  <input className="field pl-10" placeholder="Buscar por nome ou código" value={q} onChange={(e) => setQ(e.target.value)} /></label>
                <select className="field !w-auto" aria-label="Categoria" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{cats.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
                <select className="field !w-auto" aria-label="Situação" value={show} onChange={(e) => setShow(e.target.value)}><option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option></select>
              </div>
              {list.length ? (
                <Table>
                  <thead><tr><Th>Produto</Th><Th>Categoria</Th><Th>Preço</Th><Th>Estoque</Th><Th>Ativo</Th><Th className="text-right">Ações</Th></tr></thead>
                  <tbody>
                    {list.map((p) => {
                      const stock = p.variants.reduce((t, v) => t + available(v), 0)
                      return (
                        <tr key={p.id}>
                          <Td>
                            <Link to={`/admin/produtos/${p.id}`} className="flex items-center gap-3">
                              <span className="h-14 w-11 shrink-0 overflow-hidden rounded bg-linha">{p.images[0] && <img src={[...p.images].sort((a, b) => a.position - b.position)[0].url} alt="" className="h-full w-full object-cover" />}</span>
                              <span><b className="block font-semibold text-tinta">{p.name}</b><span className="text-xs text-mudo">{p.sku}</span></span>
                            </Link>
                          </Td>
                          <Td>{p.category?.name || '—'}</Td>
                          <Td>{p.promo_price != null ? <><b className="text-tinta">{money(p.promo_price)}</b> <s className="text-xs text-mudo">{money(p.price)}</s></> : money(p.price)}</Td>
                          <Td><span className={stock === 0 ? 'font-semibold text-alerta' : ''}>{stock === 0 ? 'Sem estoque' : stock}</span><Link to={`/admin/produtos/${p.id}#estoque`} className="block text-sm text-ouro underline">Colocar estoque</Link></Td>
                          <Td><Toggle checked={p.active} label={`Ativar ${p.name}`} onChange={(v) => run(() => db.update('products', p.id, { active: v }), v ? 'Produto ativado' : 'Produto desativado')} /></Td>
                          <Td className="text-right">
                            <div className="flex justify-end">
                              <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Editar ${p.name}`} onClick={() => navigate(`/admin/produtos/${p.id}`)}><Pencil size={18} /></button>
                              <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Duplicar ${p.name}`} onClick={() => run(() => duplicateProduct(p), 'Produto duplicado (fica inativo até você revisar)')}><Copy size={18} /></button>
                              <button className="grid h-11 w-11 place-items-center rounded-full hover:bg-tinta/10" aria-label={`Excluir ${p.name}`}
                                onClick={async () => { if (await confirm({ title: 'Excluir produto?', message: `"${p.name}" sai da loja e do estoque. Os pedidos antigos continuam guardados. Se só quer tirar da loja por um tempo, use o botão Ativo.`, action: 'Excluir' })) run(() => db.remove('products', p.id), 'Produto excluído') }}><Trash2 size={18} /></button>
                            </div>
                          </Td>
                        </tr>
                      )
                    })}
                  </tbody>
                </Table>
              ) : <div className="panel text-center text-mudo">{products.length ? 'Nenhum produto com esses filtros.' : <>Você ainda não cadastrou produtos. <Link className="underline" to="/admin/produtos/novo">Cadastrar o primeiro</Link></>}</div>}
            </>
          )
        }}
      </Load>
    </Page>
  )
}
