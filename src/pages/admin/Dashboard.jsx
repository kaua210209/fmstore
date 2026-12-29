import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Load, Page, PayBadge, PeriodFilter, Stat, StatusBadge, Table, Td, Th, defaultPeriod, useAsync } from '../../components/admin/ui'
import { countRows, getSettings, isSale, listProducts, loadOrders } from '../../services/admin'
import { available, dateTime, money } from '../../lib/format'

export default function Dashboard() {
  const [period, setPeriod] = useState(defaultPeriod('30'))
  const s = useAsync(async () => {
    const [orders, products, settings, reviews] = await Promise.all([loadOrders(period.from, period.to), listProducts(), getSettings(), countRows('reviews')])
    return { orders, products, settings, reviews }
  }, [period.from, period.to])

  return (
    <Page title="Painel" actions={<PeriodFilter value={period} onChange={setPeriod} />}>
      <Load s={s}>
        {({ orders, products, settings, reviews }) => {
          const low = settings.low_stock ?? 3
          const live = products.map((p) => p.variants.filter((v) => v.active).map(available))
          const out = live.filter((a) => a.every((x) => x === 0)).length
          const lowN = live.filter((a) => a.some((x) => x > 0 && x <= low)).length
          const sales = orders.filter(isSale)
          const pending = orders.filter((o) => ['aguardando_confirmacao', 'aguardando_pagamento'].includes(o.status))
          return (
            <>
              <h2 className="mb-3 text-sm text-mudo">Vendas no período</h2>
              <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Faturamento" value={money(sales.reduce((t, o) => t + Number(o.total), 0))} />
                <Stat label="Vendas confirmadas" value={sales.length} />
                <Stat label="Pedidos recebidos" value={orders.length} />
                <Stat label="Pedidos pendentes" value={pending.length} />
                <Stat label="Pedidos concluídos" value={orders.filter((o) => o.status === 'concluido').length} />
                <Stat label="Pedidos cancelados" value={orders.filter((o) => o.status === 'cancelado').length} />
              </div>
              <h2 className="mb-3 text-sm text-mudo">Loja</h2>
              <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Produtos cadastrados" value={products.length} />
                <Stat label="Produtos ativos" value={products.filter((p) => p.active).length} />
                <Stat label="Produtos inativos" value={products.filter((p) => !p.active).length} />
                <Stat label="Avaliações cadastradas" value={reviews} />
                <Stat label={`Estoque baixo (até ${low})`} value={lowN} tone={lowN ? 'warn' : ''} />
                <Stat label="Sem estoque" value={out} tone={out ? 'warn' : ''} />
              </div>
              <div className="mb-3 flex items-center justify-between"><h2 className="text-sm text-mudo">Últimos pedidos</h2><Link to="/admin/pedidos" className="text-sm text-texto underline hover:text-tinta">Ver todos</Link></div>
              {orders.length ? (
                <Table>
                  <thead><tr><Th>Pedido</Th><Th>Cliente</Th><Th>Data</Th><Th>Total</Th><Th>Pagamento</Th><Th>Status</Th></tr></thead>
                  <tbody>
                    {orders.slice(0, 6).map((o) => (
                      <tr key={o.id}>
                        <Td><Link className="font-semibold text-tinta underline" to={`/admin/pedidos/${o.id}`}>#{o.number}</Link></Td>
                        <Td>{o.customer_name}</Td><Td>{dateTime(o.created_at)}</Td><Td>{money(o.total)}</Td>
                        <Td><PayBadge status={o.payment_status} /></Td><Td><StatusBadge status={o.status} /></Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : <p className="panel text-mudo">Nenhum pedido nesse período.</p>}
            </>
          )
        }}
      </Load>
    </Page>
  )
}
