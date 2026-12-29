import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Field, Load, Page, PayBadge, StatusBadge, useAsync, useConfirm } from '../../components/admin/ui'
import { WhatsAppIcon } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { db, getOrderFull, rpc } from '../../services/admin'
import { PAY_METHOD, PAY_STATUS, STATUS, dateTime, money, whatsappLink } from '../../lib/format'

const MSG = {
  aguardando_pagamento: 'estamos aguardando o pagamento.',
  pagamento_confirmado: 'o pagamento foi confirmado. Obrigado!',
  em_preparacao: 'estamos preparando o seu pedido.',
  pronto: 'está pronto para envio ou retirada.',
  enviado: 'foi enviado!',
  concluido: 'foi concluído. Obrigado pela compra!',
  cancelado: 'foi cancelado.',
}

export default function OrderDetail() {
  const { id } = useParams()
  const s = useAsync(() => getOrderFull(id), [id])
  const toast = useToast()
  const confirm = useConfirm()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [status, setStatus] = useState(null)
  const [payment, setPayment] = useState(null)

  const apply = async (args, ok) => {
    setBusy(true)
    try { await rpc('admin_update_order', { p_order: id, ...args }); toast(ok); setStatus(null); setPayment(null); await s.reload() }
    catch (e) { toast(e.message, 'erro') } finally { setBusy(false) }
  }

  return (
    <Page title="Pedido" actions={<Link to="/admin/pedidos" className="btn btn-dark">Voltar</Link>}>
      <Load s={s}>
        {(o) => {
          const d = o.delivery
          const st = status ?? o.status
          const ps = payment ?? o.payment_status
          const locked = o.status === 'cancelado'
          const box = 'panel'
          const h = 'display mb-3 text-2xl text-tinta'
          return (
            <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
              <div className="space-y-5">
                <section className={box}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div><p className="display text-4xl text-tinta">#{o.number}</p><p className="text-sm text-mudo">{dateTime(o.created_at)}</p></div>
                    <div className="flex gap-2"><PayBadge status={o.payment_status} /><StatusBadge status={o.status} /></div>
                  </div>
                  <p className="mt-3 text-sm text-mudo">Estoque deste pedido: {o.stock_state === 'baixado' ? 'já baixado' : o.stock_state === 'reservado' ? 'reservado (ainda não baixado)' : 'não reservado'}</p>
                </section>

                <section className={box}>
                  <h2 className={h}>Itens</h2>
                  <ul className="divide-y divide-tinta/10">
                    {o.items.map((i) => (
                      <li key={i.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-linha">{i.image_url && <img src={i.image_url} alt="" className="h-full w-full object-cover" />}</div>
                        <div className="min-w-0 flex-1 text-sm"><p className="text-tinta">{i.product_name}</p><p className="text-mudo">{i.sku} · {i.size_name} · {i.color_name} · {i.quantity}x {money(i.unit_price)}</p></div>
                        <p className="font-semibold text-tinta">{money(i.unit_price * i.quantity)}</p>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-4 space-y-1 border-t border-tinta/10 pt-3 text-sm text-texto">
                    <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
                    {o.discount > 0 && <div className="flex justify-between"><dt>Desconto</dt><dd>− {money(o.discount)}</dd></div>}
                    <div className="flex justify-between"><dt>Frete</dt><dd>{money(o.shipping)}</dd></div>
                    <div className="flex justify-between pt-1 text-lg font-bold text-tinta"><dt>Total</dt><dd>{money(o.total)}</dd></div>
                  </dl>
                </section>

                <section className={box}>
                  <h2 className={h}>Histórico</h2>
                  <ul className="space-y-2 text-sm">
                    {[...o.events].sort((a, b) => b.id - a.id).map((e) => (
                      <li key={e.id} className={`flex gap-3 ${e.kind === 'alerta' ? 'rounded bg-alerta/10 p-2 text-tinta' : 'text-texto'}`}>
                        <span className="w-32 shrink-0 text-mudo">{dateTime(e.created_at)}</span>
                        <span>{e.description.replace(/\b(aguardando_confirmacao|aguardando_pagamento|pagamento_confirmado|em_preparacao|pronto|enviado|concluido|cancelado)\b/g, (m) => STATUS[m]).replace(/\b(pendente|confirmado|recusado|reembolsado)\b/g, (m) => PAY_STATUS[m])}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <div className="space-y-5">
                <section className={box}>
                  <h2 className={h}>Atualizar</h2>
                  {locked ? <p className="text-texto">Pedido cancelado. Para reabrir, escolha outro status.</p> : null}
                  <Field label="Status do pedido" className="mb-3">
                    <select className="field" value={st} onChange={(e) => setStatus(e.target.value)}>{Object.entries(STATUS).filter(([k]) => k !== 'cancelado').map(([k, l]) => <option key={k} value={k}>{l}</option>)}{locked && <option value="cancelado">Cancelado</option>}</select>
                  </Field>
                  <button className="btn btn-main mb-5 w-full" disabled={busy || st === o.status} onClick={() => apply({ p_status: st }, 'Status atualizado')}>{busy && <Loader2 className="animate-spin" size={16} />} Salvar status</button>
                  <Field label="Pagamento" className="mb-3">
                    <select className="field" value={ps} onChange={(e) => setPayment(e.target.value)}>{Object.entries(PAY_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                  </Field>
                  <button className="btn btn-dark w-full" disabled={busy || ps === o.payment_status} onClick={() => apply({ p_payment: ps }, 'Pagamento atualizado')}>Salvar pagamento</button>
                  {!locked && (
                    <button className="mt-5 w-full text-sm text-alerta underline" disabled={busy}
                      onClick={async () => { if (await confirm({ title: 'Cancelar pedido?', message: `O estoque deste pedido volta para a loja${o.payment_status === 'confirmado' ? ' e o pagamento fica como reembolsado (o reembolso em si você faz no seu provedor de pagamento)' : ''}. O pedido deixa de contar como venda.`, action: 'Cancelar pedido' })) apply({ p_status: 'cancelado' }, 'Pedido cancelado') }}>
                      Cancelar pedido
                    </button>
                  )}
                </section>

                <section className={box}>
                  <h2 className={h}>Cliente</h2>
                  <p className="text-tinta">{o.customer_name}</p>
                  <p className="text-texto">{o.customer_phone}{o.customer_email && <><br />{o.customer_email}</>}</p>
                  <a className="btn btn-dark mt-3 w-full" target="_blank" rel="noreferrer" href={whatsappLink(o.customer_phone, `Olá, ${o.customer_name.split(' ')[0]}! Seu pedido #${o.number} da FM Store Store ${MSG[o.status] || 'foi atualizado.'}`)}><WhatsAppIcon /> Avisar pelo WhatsApp</a>
                </section>

                <section className={box}>
                  <h2 className={h}>{o.delivery_method === 'entrega' ? 'Entrega' : 'Retirada'}</h2>
                  {o.delivery_method === 'entrega' ? (
                    <address className="not-italic text-texto">{d.street}, {d.house_number}{d.complement ? ` — ${d.complement}` : ''}<br />{d.district} · {d.city}/{d.state}<br />CEP {d.cep}{d.zone_name && <><br /><span className="text-mudo">{d.zone_name}</span></>}</address>
                  ) : <p className="whitespace-pre-line text-texto">{d.pickup_address || 'Retirada na loja'}</p>}
                  <p className="mt-3 text-sm text-mudo">Pagamento: {PAY_METHOD[o.payment_method]}</p>
                </section>

                <section className={box}>
                  <h2 className={h}>Observações internas</h2>
                  <ul className="mb-3 space-y-2 text-sm">
                    {o.notes.map((n) => <li key={n.id} className="rounded bg-linha p-2 text-texto"><span className="block text-xs text-mudo">{dateTime(n.created_at)}</span>{n.note}</li>)}
                    {!o.notes.length && <li className="text-mudo">Nenhuma observação.</li>}
                  </ul>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!note.trim()) return; try { await db.insert('order_notes', { order_id: id, note: note.trim() }); setNote(''); s.reload() } catch (err) { toast(err.message, 'erro') } }} className="flex gap-2">
                    <input className="field" aria-label="Nova observação" placeholder="Escrever observação" value={note} onChange={(e) => setNote(e.target.value)} />
                    <button className="btn btn-dark !px-4">Salvar</button>
                  </form>
                </section>
              </div>
            </div>
          )
        }}
      </Load>
    </Page>
  )
}
