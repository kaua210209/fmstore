import { useState } from 'react'
import { Download } from 'lucide-react'
import { Load, Page, PeriodFilter, Stat, Table, Td, Th, defaultPeriod, useAsync } from '../../components/admin/ui'
import { isSale, loadOrders } from '../../services/admin'
import { downloadCsv, num } from '../../lib/csv'
import { PAY_METHOD, date, dateTime, money } from '../../lib/format'

const localDay = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export default function Reports() {
  const [period, setPeriod] = useState(defaultPeriod('30'))
  const s = useAsync(() => loadOrders(period.from, period.to), [period.from, period.to])

  return (
    <Page title="Relatórios" actions={<PeriodFilter value={period} onChange={setPeriod} />}>
      <p className="mb-5 max-w-2xl text-sm text-mudo">Conta como venda o pedido com pagamento confirmado que não foi cancelado. Pedidos cancelados ou ainda sem pagamento não entram nos valores.</p>
      <Load s={s}>
        {(orders) => {
          const sales = orders.filter(isSale)
          const revenue = sales.reduce((t, o) => t + Number(o.total), 0)
          const units = sales.reduce((t, o) => t + o.items.reduce((a, i) => a + i.quantity, 0), 0)
          const cancelled = orders.filter((o) => o.status === 'cancelado').length

          const byProduct = {}, byCat = {}, byDay = {}
          for (const o of sales) {
            const day = localDay(o.created_at)
            byDay[day] = (byDay[day] || 0) + Number(o.total)
            for (const i of o.items) {
              const p = (byProduct[i.sku + '|' + i.product_name] ||= { name: i.product_name, sku: i.sku, qty: 0, total: 0 })
              p.qty += i.quantity; p.total += i.quantity * Number(i.unit_price)
              const c = (byCat[i.category_name || 'Sem categoria'] ||= { name: i.category_name || 'Sem categoria', qty: 0, total: 0 })
              c.qty += i.quantity; c.total += i.quantity * Number(i.unit_price)
            }
          }
          const top = Object.values(byProduct).sort((a, b) => b.qty - a.qty || b.total - a.total)
          const cats = Object.values(byCat).sort((a, b) => b.total - a.total)
          const days = Object.keys(byDay).sort()
          const monthly = days.length > 62
          const series = {}
          for (const d of days) { const k = monthly ? d.slice(0, 7) : d; series[k] = (series[k] || 0) + byDay[d] }
          const keys = Object.keys(series).sort()
          const peak = Math.max(...Object.values(series), 1)
          const label = (k) => (monthly ? `${k.slice(5)}/${k.slice(2, 4)}` : `${k.slice(8)}/${k.slice(5, 7)}`)

          return (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Stat label="Faturamento" value={money(revenue)} />
                <Stat label="Vendas" value={sales.length} />
                <Stat label="Ticket médio" value={sales.length ? money(revenue / sales.length) : money(0)} />
                <Stat label="Peças vendidas" value={units} />
                <Stat label="Pedidos cancelados" value={cancelled} />
              </div>

              <section className="panel">
                <h2 className="display mb-4 text-2xl text-tinta">Faturamento {monthly ? 'por mês' : 'por dia'}</h2>
                {keys.length ? (
                  <div className="flex h-48 items-end gap-1 overflow-x-auto pb-6" role="img" aria-label="Gráfico de faturamento">
                    {keys.map((k) => (
                      <div key={k} className="relative flex h-full min-w-[22px] flex-1 flex-col justify-end" title={`${label(k)}: ${money(series[k])}`}>
                        <div className="w-full bg-marca" style={{ height: `${Math.max((series[k] / peak) * 100, 2)}%` }} />
                        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] text-mudo">{keys.length <= 16 || keys.indexOf(k) % Math.ceil(keys.length / 12) === 0 ? label(k) : ''}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-mudo">Sem vendas nesse período.</p>}
              </section>

              <div className="grid gap-5 lg:grid-cols-2">
                <section>
                  <div className="mb-3 flex items-center justify-between"><h2 className="display text-2xl text-tinta">Produtos mais vendidos</h2>
                    <button className="btn btn-dark !min-h-10 !px-4 !text-base" disabled={!top.length} onClick={() => downloadCsv('produtos-vendidos.csv', [['Produto', 'SKU', 'Quantidade', 'Total (R$)'], ...top.map((p) => [p.name, p.sku, p.qty, num(p.total)])])}><Download size={16} /> CSV</button></div>
                  {top.length ? <Table><thead><tr><Th>Produto</Th><Th>Qtd.</Th><Th>Total</Th></tr></thead><tbody>{top.slice(0, 15).map((p) => <tr key={p.sku + p.name}><Td>{p.name}<span className="block text-xs text-mudo">{p.sku}</span></Td><Td>{p.qty}</Td><Td>{money(p.total)}</Td></tr>)}</tbody></Table> : <p className="panel text-mudo">Sem vendas nesse período.</p>}
                </section>
                <section>
                  <h2 className="display mb-3 text-2xl text-tinta">Categorias com mais vendas</h2>
                  {cats.length ? <Table><thead><tr><Th>Categoria</Th><Th>Peças</Th><Th>Total</Th></tr></thead><tbody>{cats.map((c) => <tr key={c.name}><Td>{c.name}</Td><Td>{c.qty}</Td><Td>{money(c.total)}</Td></tr>)}</tbody></Table> : <p className="panel text-mudo">Sem vendas nesse período.</p>}
                </section>
              </div>

              <section>
                <div className="mb-3 flex items-center justify-between"><h2 className="display text-2xl text-tinta">Histórico de vendas</h2>
                  <button className="btn btn-dark !min-h-10 !px-4 !text-base" disabled={!sales.length} onClick={() => downloadCsv('vendas.csv', [['Pedido', 'Data', 'Cliente', 'Pagamento', 'Subtotal (R$)', 'Desconto (R$)', 'Frete (R$)', 'Total (R$)'], ...sales.map((o) => [o.number, dateTime(o.created_at), o.customer_name, PAY_METHOD[o.payment_method], num(o.subtotal), num(o.discount), num(o.shipping), num(o.total)])])}><Download size={16} /> CSV</button></div>
                {sales.length ? <Table><thead><tr><Th>Pedido</Th><Th>Data</Th><Th>Cliente</Th><Th>Pagamento</Th><Th>Total</Th></tr></thead><tbody>{sales.slice(0, 100).map((o) => <tr key={o.id}><Td>#{o.number}</Td><Td>{date(o.created_at)}</Td><Td>{o.customer_name}</Td><Td>{PAY_METHOD[o.payment_method]}</Td><Td>{money(o.total)}</Td></tr>)}</tbody></Table> : <p className="panel text-mudo">Sem vendas nesse período.</p>}
                {sales.length > 100 && <p className="mt-2 text-sm text-mudo">Mostrando as 100 mais recentes. O CSV leva todas.</p>}
              </section>
            </div>
          )
        }}
      </Load>
    </Page>
  )
}
