import { useState } from 'react'
import { Search } from 'lucide-react'
import { Field, Load, Modal, Page, Table, Td, Th, useAsync } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { getSettings, listProducts, recentMovements, rpc } from '../../services/admin'
import { available, dateTime } from '../../lib/format'

const KIND = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste', venda: 'Venda', devolucao: 'Devolução de pedido' }

export default function Stock() {
  const [tab, setTab] = useState('saldo')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('todos')
  const [mv, setMv] = useState(null)
  const s = useAsync(async () => ({ products: await listProducts(), settings: await getSettings(), moves: await recentMovements() }), [])
  const toast = useToast()
  const [f, setF] = useState({ kind: 'entrada', qty: '', reason: '' })

  const save = async (e) => {
    e.preventDefault()
    try {
      await rpc('admin_move_stock', { p_variant: mv.id, p_kind: f.kind, p_qty: parseInt(f.qty, 10), p_reason: f.reason })
      toast('Estoque atualizado')
      setMv(null)
      s.reload()
    } catch (err) { toast(err.message, 'erro') }
  }

  return (
    <Page title="Estoque">
      <div className="mb-5 flex gap-2" role="tablist">
        {[['saldo', 'Saldo por variação'], ['historico', 'Histórico']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn ${tab === k ? 'btn-main' : 'btn-dark'}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <Load s={s}>
        {({ products, settings, moves }) => {
          const low = settings.low_stock ?? 3
          const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
          const rows = products.flatMap((p) => p.variants.map((v) => ({ ...v, product: p, avail: available(v) }))).sort((a, b) => a.product.name.localeCompare(b.product.name) || a.size.position - b.size.position)
            .filter((r) => (!q || norm(r.product.name + r.product.sku).includes(norm(q))) && (filter === 'todos' || (filter === 'baixo' ? r.avail > 0 && r.avail <= low : r.avail === 0)))
          if (tab === 'historico') {
            return moves.length ? (
              <Table>
                <thead><tr><Th>Data</Th><Th>Produto</Th><Th>Variação</Th><Th>Tipo</Th><Th>Quantidade</Th><Th>Saldo</Th><Th>Motivo</Th></tr></thead>
                <tbody>{moves.map((m) => (
                  <tr key={m.id}><Td>{dateTime(m.created_at)}</Td><Td>{m.product_name}</Td><Td>{m.variant_label}</Td><Td>{KIND[m.kind]}</Td>
                    <Td className={m.delta < 0 ? 'text-alerta' : 'text-tinta'}>{m.delta > 0 ? '+' : ''}{m.delta}</Td><Td>{m.balance}</Td><Td>{m.reason}</Td></tr>
                ))}</tbody>
              </Table>
            ) : <p className="panel text-mudo">Ainda não há movimentações.</p>
          }
          return (
            <>
              <div className="mb-4 flex flex-wrap gap-3">
                <label className="relative min-w-0 flex-1 basis-56"><span className="sr-only">Buscar</span><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mudo" />
                  <input className="field pl-10" placeholder="Buscar produto" value={q} onChange={(e) => setQ(e.target.value)} /></label>
                <select className="field !w-auto" aria-label="Filtro" value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="todos">Todas</option><option value="baixo">Estoque baixo (até {low})</option><option value="zero">Sem estoque</option></select>
              </div>
              {rows.length ? (
                <Table>
                  <thead><tr><Th>Produto</Th><Th>Tamanho</Th><Th>Cor</Th><Th>No estoque</Th><Th>Reservado</Th><Th>Disponível</Th><Th className="text-right">Ação</Th></tr></thead>
                  <tbody>{rows.map((r) => (
                    <tr key={r.id}>
                      <Td><b className="text-tinta">{r.product.name}</b>{!r.active && <span className="ml-2 text-xs text-mudo">(fora de venda)</span>}</Td>
                      <Td>{r.size.name}</Td><Td>{r.color.name}</Td><Td>{r.stock}</Td><Td>{r.reserved}</Td>
                      <Td className={r.avail === 0 ? 'font-semibold text-alerta' : r.avail <= low ? 'font-semibold text-tinta' : ''}>{r.avail === 0 ? 'Sem estoque' : r.avail <= low ? `${r.avail} (baixo)` : r.avail}</Td>
                      <Td className="text-right"><button className="btn btn-dark !min-h-10 !px-4 !text-base" onClick={() => { setMv({ id: r.id, label: `${r.product.name} · ${r.size.name} / ${r.color.name}`, stock: r.stock }); setF({ kind: 'entrada', qty: '', reason: '' }) }}>Movimentar</button></Td>
                    </tr>
                  ))}</tbody>
                </Table>
              ) : <p className="panel text-mudo">Nenhuma variação encontrada.</p>}
            </>
          )
        }}
      </Load>
      {mv && (
        <Modal title="Movimentar estoque" onClose={() => setMv(null)}>
          <form onSubmit={save} className="space-y-4">
            <p className="text-texto">{mv.label}<span className="block text-sm text-mudo">Hoje no estoque: {mv.stock}</span></p>
            <Field label="O que aconteceu"><select className="field" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
              <option value="entrada">Entrada (chegou mercadoria)</option><option value="saida">Saída (perda, doação, venda fora do site)</option><option value="ajuste">Ajuste (contei e o número certo é…)</option></select></Field>
            <Field label={f.kind === 'ajuste' ? 'Quantidade correta no estoque' : 'Quantidade'}><input className="field" type="number" min={f.kind === 'ajuste' ? 0 : 1} required inputMode="numeric" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
            <Field label="Motivo"><input className="field" required placeholder="Ex.: reposição do fornecedor" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></Field>
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-dark" onClick={() => setMv(null)}>Cancelar</button><button className="btn btn-main">Salvar</button></div>
          </form>
        </Modal>
      )}
    </Page>
  )
}
