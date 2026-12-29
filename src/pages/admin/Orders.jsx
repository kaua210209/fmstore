import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Load, Page, PayBadge, PeriodFilter, StatusBadge, Table, Td, Th, defaultPeriod, useAsync } from '../../components/admin/ui'
import { loadOrders } from '../../services/admin'
import { PAY_METHOD, PAY_STATUS, STATUS, dateTime, money } from '../../lib/format'

export default function Orders() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState(defaultPeriod('30'))
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [pay, setPay] = useState('')
  const [limit, setLimit] = useState(50)
  const s = useAsync(() => loadOrders(period.from, period.to), [period.from, period.to])
  const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

  return (
    <Page title="Pedidos">
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-1 basis-56"><span className="sr-only">Buscar</span><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mudo" />
          <input className="field pl-10" placeholder="Número do pedido, nome ou telefone" value={q} onChange={(e) => { setQ(e.target.value); setLimit(50) }} /></label>
        <select className="field !w-auto" aria-label="Status do pedido" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Todos os status</option>{Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select className="field !w-auto" aria-label="Pagamento" value={pay} onChange={(e) => setPay(e.target.value)}><option value="">Todos os pagamentos</option>{Object.entries(PAY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <PeriodFilter value={period} onChange={setPeriod} />
      </div>
      <Load s={s}>
        {(orders) => {
          const term = norm(q.replace(/^#/, ''))
          const list = orders.filter((o) => (!status || o.status === status) && (!pay || o.payment_status === pay) &&
            (!term || String(o.number) === term || norm(o.customer_name).includes(term) || o.customer_phone.includes(term.replace(/\D/g, '') || '§')))
          return list.length ? (
            <>
              <Table>
                <thead><tr><Th>Pedido</Th><Th>Data</Th><Th>Cliente</Th><Th>Forma</Th><Th>Total</Th><Th>Pagamento</Th><Th>Status</Th><Th>Ação</Th></tr></thead>
                <tbody>{list.slice(0, limit).map((o) => (
                  <tr key={o.id}>
                    <Td><b className="text-tinta">#{o.number}</b></Td>
                    <Td>{dateTime(o.created_at)}</Td><Td>{o.customer_name}</Td><Td>{PAY_METHOD[o.payment_method]}</Td><Td>{money(o.total)}</Td>
                    <Td><PayBadge status={o.payment_status} /></Td><Td><StatusBadge status={o.status} /></Td>
                    <Td><button type="button" className="btn btn-main !min-h-10 !px-4 !text-base" onClick={() => navigate(`/admin/pedidos/${o.id}`)}>Abrir pedido</button></Td>
                  </tr>))}</tbody>
              </Table>
              <p className="mt-3 text-sm text-mudo">{list.length} {list.length === 1 ? 'pedido' : 'pedidos'}</p>
              {list.length > limit && <button className="btn btn-dark mt-3" onClick={() => setLimit((l) => l + 50)}>Mostrar mais</button>}
            </>
          ) : <p className="panel text-mudo">Nenhum pedido encontrado.</p>
        }}
      </Load>
    </Page>
  )
}
