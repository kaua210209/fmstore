import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Banknote, Loader2, QrCode, Store, Truck } from 'lucide-react'
import { Photo } from '../components/ProductCard'
import { Empty, Loading, WhatsAppIcon } from '../components/ui'
import { Totals } from './CartPage'
import { useToast } from '../components/Toast'
import { useStore } from '../contexts/StoreContext'
import { useCart } from '../contexts/CartContext'
import { createOrder, findZone } from '../services/store'
import { finalPrice, money, whatsappLink } from '../lib/format'

const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
const maskPhone = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}
const maskCep = (v) => { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d }

const PAY = {
  pix: ['Pix', QrCode],
  na_entrega: ['Pagar na entrega ou retirada', Banknote],
}

function Field({ label, error, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-alerta" role="alert">{error}</span>}
    </label>
  )
}

export default function Checkout() {
  const { settings, zones, ready } = useStore()
  const cart = useCart()
  const toast = useToast()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [cepBusy, setCepBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const [f, setF] = useState({ name: '', phone: '', email: '', cep: '', state: '', city: '', district: '', street: '', number: '', complement: '' })
  const [delivery, setDelivery] = useState('')
  const [payment, setPayment] = useState('')

  const deliveryOpts = ['entrega', 'retirada'].filter((d) => settings?.delivery?.[d])
  const payOpts = Object.keys(PAY).filter((k) => settings?.payments?.[k]?.enabled)
  useEffect(() => { if (settings) { setDelivery((d) => d || deliveryOpts[0] || ''); setPayment((p) => p || payOpts[0] || '') } }, [settings]) // eslint-disable-line

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })) }
  const cepDigits = f.cep.replace(/\D/g, '')

  useEffect(() => {
    if (cepDigits.length !== 8 || delivery !== 'entrega') return
    const ctl = new AbortController()
    setCepBusy(true)
    fetch(`https://viacep.com.br/ws/${cepDigits}/json/`, { signal: ctl.signal })
      .then((r) => r.json())
      .then((d) => { if (!d.erro) setF((x) => ({ ...x, state: d.uf || x.state, city: d.localidade || x.city, district: d.bairro || x.district, street: d.logradouro || x.street })) })
      .catch(() => {})
      .finally(() => setCepBusy(false))
    return () => ctl.abort()
  }, [cepDigits, delivery])

  const zone = useMemo(() => (delivery === 'entrega' && cepDigits.length === 8 && f.state && f.city ? findZone(zones || [], f) : null), [delivery, cepDigits, f.state, f.city, zones]) // eslint-disable-line
  const addressReady = delivery === 'entrega' && cepDigits.length === 8 && f.state && f.city
  const shipping = delivery === 'retirada' ? 0 : zone ? (zone.free_over != null && cart.total >= Number(zone.free_over) ? 0 : Number(zone.fee)) : null

  if (!ready) return <Loading />
  if (busy === 'done' || (!cart.lines.length && !busy)) {
    return <Empty title="Seu carrinho está vazio"><Link to="/produtos" className="btn btn-main mt-3">Ver produtos</Link></Empty>
  }
  if (!deliveryOpts.length || !payOpts.length) {
    return (
      <Empty title="Compra indisponível no momento">
        A loja está ajustando as formas de {!deliveryOpts.length ? 'entrega' : 'pagamento'}. Fale com a gente pelo WhatsApp.
        <a className="btn btn-main mt-4" href={whatsappLink(settings.whatsapp, settings.whatsapp_message)} target="_blank" rel="noreferrer"><WhatsAppIcon /> Chamar no WhatsApp</a>
      </Empty>
    )
  }

  const validate = () => {
    const e = {}
    if (f.name.trim().length < 3 || !f.name.trim().includes(' ')) e.name = 'Informe nome e sobrenome.'
    const ph = f.phone.replace(/\D/g, '')
    if (ph.length < 10) e.phone = 'Informe o telefone com DDD.'
    if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) e.email = 'E-mail inválido.'
    if (delivery === 'entrega') {
      if (cepDigits.length !== 8) e.cep = 'Informe o CEP com 8 números.'
      for (const [k, m] of [['state', 'Escolha o estado.'], ['city', 'Informe a cidade.'], ['district', 'Informe o bairro.'], ['street', 'Informe a rua.'], ['number', 'Informe o número.']]) if (!f[k].trim()) e[k] = m
    }
    return e
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (busy) return
    if (!cart.valid) return toast('Tem item com problema de estoque. Volte ao carrinho e ajuste.', 'erro')
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) {
      toast('Confira os campos destacados.', 'erro')
      document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    if (delivery === 'entrega' && !zone) return toast('Ainda não entregamos nesse endereço. Fale com a loja pelo WhatsApp.', 'erro')
    setBusy(true)
    try {
      const { token } = await createOrder({
        name: f.name, phone: f.phone, email: f.email,
        delivery_method: delivery, payment_method: payment,
        address: delivery === 'entrega' ? { cep: f.cep, state: f.state, city: f.city, district: f.district, street: f.street, number: f.number, complement: f.complement } : {},
        items: cart.lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity })),
      })
      setBusy('done')
      cart.clear()
      navigate(`/pedido/${token}`, { replace: true, state: { novo: true } })
    } catch (err) {
      setBusy(false)
      toast(err.message || 'Não foi possível concluir o pedido. Tente de novo.', 'erro')
    }
  }

  const radio = (active) => `flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-colors ${active ? 'border-marca bg-marca/10' : 'border-tinta/15 hover:border-tinta/40'}`

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="display mb-8 text-5xl text-tinta sm:text-7xl">Finalizar compra</h1>
      <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_390px]">
        <div className="space-y-6">
          <section className="panel">
            <h2 className="display mb-4 text-3xl text-tinta">Seus dados</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome completo" error={errors.name} className="sm:col-span-2"><input className="field" autoComplete="name" value={f.name} onChange={set('name')} /></Field>
              <Field label="Telefone (WhatsApp)" error={errors.phone}><input className="field" inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={f.phone} onChange={(e) => set('phone')({ target: { value: maskPhone(e.target.value) } })} /></Field>
              <Field label="E-mail (opcional)" error={errors.email}><input className="field" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
            </div>
          </section>

          <section className="panel">
            <h2 className="display mb-4 text-3xl text-tinta">Entrega</h2>
            {deliveryOpts.length > 1 && (
              <div className="mb-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Forma de entrega">
                {deliveryOpts.map((d) => (
                  <label key={d} className={radio(delivery === d)}>
                    <input type="radio" name="delivery" className="accent-marca" checked={delivery === d} onChange={() => setDelivery(d)} />
                    {d === 'entrega' ? <Truck size={20} /> : <Store size={20} />}
                    <span className="font-medium text-tinta">{d === 'entrega' ? 'Receber em casa' : 'Retirar na loja'}</span>
                  </label>
                ))}
              </div>
            )}
            {delivery === 'retirada' ? (
              <div className="rounded-lg bg-linha p-4 text-texto">
                <p className="font-medium text-tinta">Retirada na loja</p>
                {settings.delivery.pickup_address && <p className="mt-1 whitespace-pre-line">{settings.delivery.pickup_address}</p>}
                {settings.delivery.pickup_estimate && <p className="mt-1 text-mudo">{settings.delivery.pickup_estimate}</p>}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-6">
                <Field label={cepBusy ? 'CEP (buscando…)' : 'CEP'} error={errors.cep} className="sm:col-span-2"><input className="field" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" value={f.cep} onChange={(e) => set('cep')({ target: { value: maskCep(e.target.value) } })} /></Field>
                <Field label="Estado" error={errors.state} className="sm:col-span-2">
                  <select className="field" autoComplete="address-level1" value={f.state} onChange={set('state')}><option value="">Escolha</option>{UFS.map((u) => <option key={u}>{u}</option>)}</select>
                </Field>
                <Field label="Cidade" error={errors.city} className="sm:col-span-2"><input className="field" autoComplete="address-level2" value={f.city} onChange={set('city')} /></Field>
                <Field label="Bairro" error={errors.district} className="sm:col-span-2"><input className="field" value={f.district} onChange={set('district')} /></Field>
                <Field label="Rua" error={errors.street} className="sm:col-span-4"><input className="field" autoComplete="address-line1" value={f.street} onChange={set('street')} /></Field>
                <Field label="Número" error={errors.number} className="sm:col-span-2"><input className="field" value={f.number} onChange={set('number')} /></Field>
                <Field label="Complemento (opcional)" className="sm:col-span-4"><input className="field" autoComplete="address-line2" value={f.complement} onChange={set('complement')} /></Field>
                {addressReady && !zone && (
                  <p className="rounded-lg bg-alerta/10 p-3 text-sm text-tinta sm:col-span-6" role="alert">
                    Ainda não entregamos nesse endereço.{' '}
                    <a className="font-semibold underline" target="_blank" rel="noreferrer" href={whatsappLink(settings.whatsapp, `Oi! Gostaria de saber se entregam no CEP ${f.cep} (${f.city}/${f.state}).`)}>Perguntar no WhatsApp</a>
                  </p>
                )}
                {zone && <p className="text-sm text-texto sm:col-span-6">{zone.name}{zone.estimate ? ` · ${zone.estimate}` : ''}</p>}
              </div>
            )}
          </section>

          <section className="panel">
            <h2 className="display mb-4 text-3xl text-tinta">Pagamento</h2>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Forma de pagamento">
              {payOpts.map((k) => {
                const [label, Icon] = PAY[k]
                return (
                  <label key={k} className={radio(payment === k)}>
                    <input type="radio" name="payment" className="accent-marca" checked={payment === k} onChange={() => setPayment(k)} />
                    <Icon size={20} /> <span className="font-medium text-tinta">{label}</span>
                  </label>
                )
              })}
            </div>
            <p className="mt-3 text-sm text-mudo">
              {payment === 'pix' && 'Depois de confirmar, mostramos o código Pix para você pagar.'}
              {payment === 'na_entrega' && 'Você paga quando receber ou retirar o pedido.'}
            </p>
          </section>
        </div>

        <aside className="panel h-fit lg:sticky lg:top-24">
          <h2 className="display mb-4 text-3xl text-tinta">Resumo</h2>
          <ul className="mb-5 space-y-3">
            {cart.lines.map((l) => (
              <li key={l.variantId} className="flex gap-3">
                <div className="h-16 w-14 shrink-0 overflow-hidden rounded bg-linha"><Photo src={l.product?.images[0]?.url} alt="" /></div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="line-clamp-2 text-tinta">{l.product?.name}</p>
                  <p className="text-mudo">{l.variant?.size.name} · {l.variant?.color.name} · {l.quantity}x</p>
                </div>
                <p className="text-sm font-semibold text-tinta">{l.product && money(finalPrice(l.product) * l.quantity)}</p>
              </li>
            ))}
          </ul>
          <Totals subtotal={cart.subtotal} discount={cart.discount} shipping={shipping} total={cart.total + (shipping || 0)} shippingNote={delivery === 'entrega' ? 'Informe o CEP' : ''} />
          <button className="btn btn-main mt-6 w-full" disabled={!!busy}>
            {busy ? <><Loader2 className="animate-spin" size={20} /> Enviando pedido…</> : 'Confirmar pedido'}
          </button>
          <Link to="/carrinho" className="mt-4 block text-center text-sm text-texto underline hover:text-tinta">Voltar ao carrinho</Link>
        </aside>
      </form>
    </div>
  )
}
