import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CheckCircle2, Copy } from 'lucide-react'
import { Empty, Loading, WhatsAppIcon } from '../components/ui'
import { Totals } from './CartPage'
import { Photo } from '../components/ProductCard'
import { useToast } from '../components/Toast'
import { useStore } from '../contexts/StoreContext'
import { getOrder } from '../services/store'
import { PAY_METHOD, PAY_STATUS, STATUS, dateTime, money, whatsappLink } from '../lib/format'
import { pixCode } from '../lib/pix'

const FLOW = ['aguardando_pagamento', 'pagamento_confirmado', 'em_preparacao', 'pronto', 'enviado', 'concluido']

function PixBox({ order, settings }) {
  const toast = useToast()
  const px = settings.payments.pix
  const [qr, setQr] = useState('')
  const code = px.pix_key ? pixCode({ key: px.pix_key, name: px.pix_name || settings.name, city: px.pix_city || 'Brasil', amount: order.total, txid: `FM${order.number}` }) : ''
  useEffect(() => {
    if (!code) return
    import('qrcode').then((Q) => Q.toDataURL(code, { margin: 1, width: 240 })).then(setQr)
  }, [code])
  if (!code) return <p className="text-texto">Para pagar com Pix, chame a loja no WhatsApp informando o número do pedido.</p>
  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      {qr && <img src={qr} alt="QR Code do Pix" className="h-44 w-44 shrink-0 rounded-lg bg-white p-2" />}
      <div className="min-w-0 flex-1">
        <p className="text-texto">Abra o app do seu banco, escolha Pix e leia o QR Code ou use o Pix copia e cola.</p>
        <textarea readOnly className="field mt-3 h-24 resize-none font-mono text-xs" value={code} aria-label="Pix copia e cola" onFocus={(e) => e.target.select()} />
        <button className="btn btn-dark mt-3" onClick={() => navigator.clipboard.writeText(code).then(() => toast('Código Pix copiado'), () => toast('Não deu para copiar. Selecione o código e copie.', 'erro'))}><Copy size={18} /> Copiar código</button>
        <p className="mt-3 text-sm text-mudo">Depois de pagar, envie o comprovante pelo WhatsApp para a gente confirmar mais rápido.</p>
      </div>
    </div>
  )
}

export default function OrderPage() {
  const { token } = useParams()
  const { state } = useLocation()
  const { settings, ready } = useStore()
  const toast = useToast()
  const [order, setOrder] = useState(undefined)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    const load = () => getOrder(token).then((o) => { if (alive) { setOrder(o); setFailed(false) } }).catch(() => alive && setFailed(true))
    load()
    const t = setInterval(() => { if (document.visibilityState === 'visible') load() }, 20000)
    return () => { alive = false; clearInterval(t) }
  }, [token])

  if (!ready || (order === undefined && !failed)) return <Loading />
  if (failed && order === undefined) return <Empty title="Não conseguimos abrir o pedido">Verifique sua conexão e abra o link de novo.</Empty>
  if (!order) return <Empty title="Pedido não encontrado"><Link to="/produtos" className="btn btn-main mt-3">Ver produtos</Link></Empty>

  const d = order.delivery
  const cancelled = order.status === 'cancelado'
  const pending = order.payment_status === 'pendente' && !cancelled
  const step = FLOW.indexOf(order.status === 'aguardando_confirmacao' ? 'aguardando_pagamento' : order.status)
  const flow = order.payment_method === 'na_entrega' ? FLOW.filter((s) => s !== 'aguardando_pagamento') : FLOW
  const wa = whatsappLink(settings.whatsapp, `Olá! Sobre o meu pedido, em nome de ${order.customer_name} (${money(order.total)}).`)

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      {state?.novo && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-ouro-claro bg-marca/10 p-4" role="status">
          <CheckCircle2 className="mt-0.5 shrink-0 text-ouro" />
          <div>
            <p className="font-semibold text-tinta">Pedido recebido!</p>
            <p className="text-texto">Guarde o link desta página para acompanhar seu pedido.</p>
          </div>
        </div>
      )}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="display text-5xl text-tinta sm:text-7xl">Seu pedido</h1>
          <p className="mt-1 text-mudo">{dateTime(order.created_at)}</p>
        </div>
        <span className={`px-3 py-1.5 font-display text-lg font-bold italic uppercase ${cancelled ? 'bg-alerta text-white' : 'bg-tinta text-fundo'}`}>{STATUS[order.status]}</span>
      </div>

      {!cancelled && (
        <ol className="panel mb-6 grid grid-cols-2 gap-3 sm:flex sm:justify-between" aria-label="Andamento do pedido">
          {flow.map((s, i) => {
            const done = FLOW.indexOf(s) <= step
            return (
              <li key={s} className={`flex items-center gap-2 text-sm ${done ? 'text-tinta' : 'text-mudo/60'}`} aria-current={FLOW.indexOf(s) === step ? 'step' : undefined}>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${done ? 'bg-marca text-fundo' : 'border border-tinta/20'}`}>{done ? '✓' : i + 1}</span>
                {STATUS[s]}
              </li>
            )
          })}
        </ol>
      )}

      <section className="panel mb-6">
        <h2 className="display mb-3 text-3xl text-tinta">Pagamento · {PAY_METHOD[order.payment_method]}</h2>
        {cancelled ? (
          <p className="text-texto">Este pedido foi cancelado. Se tiver dúvida, fale com a loja.</p>
        ) : order.payment_status === 'confirmado' ? (
          <p className="flex items-center gap-2 text-tinta"><CheckCircle2 className="text-ouro" size={20} /> Pagamento confirmado.</p>
        ) : order.payment_method === 'na_entrega' ? (
          <p className="text-texto">Você paga {money(order.total)} quando {order.delivery_method === 'entrega' ? 'receber' : 'retirar'} o pedido. A loja vai confirmar com você pelo WhatsApp.</p>
        ) : (
          pending && <PixBox order={order} settings={settings} />
        )}
        {!pending && order.payment_status !== 'confirmado' && <p className="mt-2 text-sm text-mudo">Situação do pagamento: {PAY_STATUS[order.payment_status]}</p>}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="panel">
          <h2 className="display mb-3 text-3xl text-tinta">{order.delivery_method === 'entrega' ? 'Entrega' : 'Retirada'}</h2>
          {order.delivery_method === 'entrega' ? (
            <address className="not-italic text-texto">
              {d.street}, {d.house_number}{d.complement ? ` — ${d.complement}` : ''}<br />{d.district} · {d.city}/{d.state}<br />CEP {d.cep}
            </address>
          ) : <p className="whitespace-pre-line text-texto">{d.pickup_address || 'A loja vai informar o endereço de retirada.'}</p>}
          {d.estimate && <p className="mt-2 text-sm text-mudo">Prazo: {d.estimate}</p>}
        </section>
        <section className="panel">
          <h2 className="display mb-3 text-3xl text-tinta">Valores</h2>
          <Totals subtotal={order.subtotal} discount={order.discount} shipping={order.shipping} total={order.total} />
        </section>
      </div>

      <section className="panel mt-6">
        <h2 className="display mb-4 text-3xl text-tinta">Itens</h2>
        <ul className="divide-y divide-tinta/10">
          {order.items.map((i, k) => (
            <li key={k} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-linha"><Photo src={i.image_url} alt="" /></div>
              <div className="min-w-0 flex-1 text-sm"><p className="text-tinta">{i.product_name}</p><p className="text-mudo">{i.size_name} · {i.color_name} · {i.quantity}x {money(i.unit_price)}</p></div>
              <p className="font-semibold text-tinta">{money(i.unit_price * i.quantity)}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <a href={wa} target="_blank" rel="noreferrer" className="btn btn-main"><WhatsAppIcon /> Falar sobre este pedido</a>
        <Link to="/produtos" className="btn btn-dark">Continuar comprando</Link>
      </div>
    </div>
  )
}
