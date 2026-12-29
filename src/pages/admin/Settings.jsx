import { useEffect, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { Check, Field, ImageInput, Load, Modal, Page, Table, Td, Th, Toggle, useAsync, useConfirm } from '../../components/admin/ui'
import { useToast } from '../../components/Toast'
import { db, getSettings, rpc, saveSettings } from '../../services/admin'
import { useAuth } from '../../contexts/AuthContext'
import { money } from '../../lib/format'
import { DEFAULT_BG, LOOKS } from '../../lib/look'

const TABS = [['loja', 'Loja'], ['aparencia', 'Aparência'], ['pagamento', 'Pagamentos'], ['entrega', 'Entrega'], ['textos', 'Textos'], ['equipe', 'Equipe']]
const MATCH = { todos: 'Todos os endereços', estado: 'Estado (sigla)', cidade: 'Cidade', cep: 'Faixa de CEP (começa com)' }

function Zones() {
  const s = useAsync(() => db.list('delivery_zones', 'position'), [])
  const toast = useToast()
  const confirm = useConfirm()
  const [z, setZ] = useState(null)
  const run = async (fn, ok) => { try { await fn(); toast(ok); await s.reload(); return true } catch (e) { toast(e.message, 'erro'); return false } }
  const save = async (e) => {
    e.preventDefault()
    const row = { name: z.name.trim(), match_type: z.match_type, match_value: z.match_type === 'todos' ? '' : z.match_value.trim(), fee: Number(String(z.fee).replace(',', '.')) || 0, free_over: z.free_over === '' || z.free_over == null ? null : Number(String(z.free_over).replace(',', '.')), estimate: z.estimate?.trim() || null, active: z.active }
    if (row.match_type !== 'todos' && !row.match_value) return toast('Informe o estado, a cidade ou o CEP dessa região.', 'erro')
    if (await run(() => (z.id ? db.update('delivery_zones', z.id, row) : db.insert('delivery_zones', { ...row, position: s.data.length })), 'Região salva')) setZ(null)
  }
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between"><h3 className="display text-2xl text-tinta">Regiões atendidas e frete</h3>
        <button className="btn btn-dark !min-h-10 !px-4 !text-base" onClick={() => setZ({ name: '', match_type: 'todos', match_value: '', fee: '', free_over: '', estimate: '', active: true })}><Plus size={16} /> Nova região</button></div>
      <p className="mb-3 text-sm text-mudo">Quando mais de uma região serve para o endereço, vale a mais específica: CEP, depois cidade, depois estado, depois "todos".</p>
      <Load s={s}>
        {(list) => list.length ? (
          <Table>
            <thead><tr><Th>Região</Th><Th>Vale para</Th><Th>Frete</Th><Th>Grátis acima de</Th><Th>Prazo</Th><Th>Ativa</Th><Th /></tr></thead>
            <tbody>{list.map((x) => (
              <tr key={x.id}>
                <Td className="text-tinta">{x.name}</Td><Td>{MATCH[x.match_type].split(' (')[0]}{x.match_value && `: ${x.match_value}`}</Td><Td>{money(x.fee)}</Td><Td>{x.free_over != null ? money(x.free_over) : '—'}</Td><Td>{x.estimate || '—'}</Td>
                <Td><Toggle checked={x.active} label={`Ativar ${x.name}`} onChange={(v) => run(() => db.update('delivery_zones', x.id, { active: v }), 'Salvo')} /></Td>
                <Td><div className="flex">
                  <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10" aria-label="Editar" onClick={() => setZ({ ...x, free_over: x.free_over ?? '', estimate: x.estimate || '' })}><Pencil size={16} /></button>
                  <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-tinta/10" aria-label="Excluir" onClick={async () => { if (await confirm({ title: 'Excluir região?', message: `Quem estiver nessa região deixa de poder pedir entrega, a menos que outra região sirva.`, action: 'Excluir' })) run(() => db.remove('delivery_zones', x.id), 'Região excluída') }}><Trash2 size={16} /></button>
                </div></Td>
              </tr>))}</tbody>
          </Table>
        ) : <p className="panel text-mudo">Nenhuma região cadastrada. Sem regiões, ninguém consegue pedir entrega (a retirada continua funcionando).</p>}
      </Load>
      {z && (
        <Modal title={z.id ? 'Editar região' : 'Nova região'} onClose={() => setZ(null)}>
          <form onSubmit={save} className="space-y-4">
            <Field label="Nome"><input className="field" required placeholder="Ex.: Muriaé" value={z.name} onChange={(e) => setZ({ ...z, name: e.target.value })} /></Field>
            <Field label="Vale para"><select className="field" value={z.match_type} onChange={(e) => setZ({ ...z, match_type: e.target.value })}>{Object.entries(MATCH).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            {z.match_type !== 'todos' && <Field label={z.match_type === 'estado' ? 'Sigla do estado' : z.match_type === 'cidade' ? 'Nome da cidade' : 'Início do CEP'} hint={z.match_type === 'cep' ? 'Ex.: 36880 pega todos os CEPs que começam com 36880' : undefined}><input className="field" required value={z.match_value} onChange={(e) => setZ({ ...z, match_value: e.target.value })} /></Field>}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Frete (R$)"><input className="field" inputMode="decimal" required value={z.fee} onChange={(e) => setZ({ ...z, fee: e.target.value })} /></Field>
              <Field label="Frete grátis acima de (R$)" hint="Vazio = nunca é grátis"><input className="field" inputMode="decimal" value={z.free_over} onChange={(e) => setZ({ ...z, free_over: e.target.value })} /></Field>
            </div>
            <Field label="Prazo estimado"><input className="field" placeholder="Ex.: 2 a 4 dias úteis" value={z.estimate} onChange={(e) => setZ({ ...z, estimate: e.target.value })} /></Field>
            <Check checked={z.active} onChange={(v) => setZ({ ...z, active: v })}>Ativa</Check>
            <div className="flex justify-end gap-2"><button type="button" className="btn btn-dark" onClick={() => setZ(null)}>Cancelar</button><button className="btn btn-main">Salvar</button></div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function Team({ me }) {
  const s = useAsync(() => db.list('admins', 'created_at'), [])
  const toast = useToast()
  const confirm = useConfirm()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('equipe')
  const run = async (fn, ok) => { try { await fn(); toast(ok); await s.reload(); return true } catch (e) { toast(e.message, 'erro'); return false } }
  return (
    <div className="space-y-5">
      <p className="max-w-2xl text-sm text-mudo">O <b>dono</b> mexe em tudo, inclusive configurações e equipe. A <b>equipe</b> cuida de produtos, estoque, pedidos, avaliações e página inicial. Para liberar alguém, crie o usuário em Supabase › Authentication › Users e informe o e-mail aqui.</p>
      <Load s={s}>
        {(list) => (
          <Table>
            <thead><tr><Th>E-mail</Th><Th>Papel</Th><Th /></tr></thead>
            <tbody>{list.map((a) => (
              <tr key={a.user_id}><Td className="text-tinta">{a.email}{a.user_id === me && ' (você)'}</Td><Td>{a.role === 'dono' ? 'Dono' : 'Equipe'}</Td>
                <Td className="text-right">{a.user_id !== me && <button className="text-sm underline" onClick={async () => { if (await confirm({ title: 'Remover acesso?', message: `${a.email} não entra mais no painel.`, action: 'Remover' })) run(() => db.remove('admins', a.user_id, 'user_id'), 'Acesso removido') }}>Remover</button>}</Td></tr>
            ))}</tbody>
          </Table>
        )}
      </Load>
      <form className="panel flex flex-wrap items-end gap-3" onSubmit={async (e) => { e.preventDefault(); if (await run(() => rpc('admin_add_member', { p_email: email, p_role: role }), 'Acesso liberado')) setEmail('') }}>
        <Field label="E-mail do novo administrador" className="min-w-0 flex-1 basis-60"><input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Papel"><select className="field" value={role} onChange={(e) => setRole(e.target.value)}><option value="equipe">Equipe</option><option value="dono">Dono</option></select></Field>
        <button className="btn btn-main">Liberar acesso</button>
      </form>
    </div>
  )
}

export default function Settings() {
  const { isOwner, session } = useAuth()
  const s = useAsync(getSettings, [])
  const toast = useToast()
  const [tab, setTab] = useState('loja')
  const [c, setC] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (s.data) setC(structuredClone(s.data)) }, [s.data])
  if (!isOwner) return <Page title="Configurações"><p className="panel text-texto">Só o dono da loja acessa as configurações.</p></Page>

  const upd = (fn) => setC((x) => { const n = structuredClone(x); fn(n); return n })
  const bind = (k) => ({ value: c[k] ?? '', onChange: (e) => upd((n) => { n[k] = e.target.value }) })

  const save = async () => {
    const p = c.payments
    if (p.pix.enabled && !p.pix.pix_key.trim()) return toast('Informe a chave Pix, ou desligue o Pix.', 'erro')
    if (!c.name.trim()) return toast('Informe o nome da loja.', 'erro')
    setBusy(true)
    try {
      const out = { ...c, whatsapp: String(c.whatsapp).replace(/\D/g, ''), payments: { pix: { ...p.pix, provider: 'manual' }, na_entrega: p.na_entrega } }
      delete out.nav
      await saveSettings(out)
      toast('Configurações salvas')
      s.reload()
    } catch (e) { toast(e.message, 'erro') } finally { setBusy(false) }
  }

  return (
    <Page title="Configurações">
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`btn !min-h-10 !px-4 !text-base ${tab === k ? 'btn-main' : 'btn-dark'}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <Load s={{ ...s, loading: s.loading || !c, data: c }}>
        {() => (
          <>
            {tab === 'loja' && (
              <section className="panel grid gap-4 sm:grid-cols-2">
                <Field label="Nome da loja"><input className="field" {...bind('name')} /></Field>
                <ImageInput label="Logo (se vazio, usa a logo padrão da FM Store)" folder="logo" ratio="aspect-video" value={c.logo_url} onChange={(u) => upd((n) => { n.logo_url = u })} />
                <Field label="WhatsApp da loja" hint="Com DDD. Ex.: 32 99137-3856"><input className="field" inputMode="tel" {...bind('whatsapp')} /></Field>
                <Field label="Mensagem inicial do WhatsApp"><input className="field" {...bind('whatsapp_message')} /></Field>
                <Field label="E-mail de contato"><input className="field" type="email" {...bind('email')} /></Field>
                <Field label="Horário de atendimento"><textarea className="field" placeholder="Seg a sex, 9h às 18h" {...bind('hours')} /></Field>
                <Field label="Endereço" className="sm:col-span-2"><textarea className="field" {...bind('address')} /></Field>
                <Field label="Instagram (link)"><input className="field" placeholder="https://instagram.com/…" {...bind('instagram')} /></Field>
                <Field label="Facebook (link)"><input className="field" {...bind('facebook')} /></Field>
                <Field label="TikTok (link)"><input className="field" {...bind('tiktok')} /></Field>
              </section>
            )}

            {tab === 'aparencia' && (
              <section className="panel space-y-6">
                <div>
                  <h3 className="display mb-1 text-2xl text-tinta">Fundo da loja</h3>
                  <p className="mb-3 text-sm text-mudo">Escolha o visual da loja: escuro com prata ou branco. A mudança aparece assim que você salvar.</p>
                  <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Estilo do fundo">
                    {Object.entries(LOOKS).map(([k, l]) => {
                      const on = (c.background?.style ?? DEFAULT_BG.style) === k
                      return (
                        <label key={k} className={`cursor-pointer rounded-lg border p-4 transition-colors ${on ? 'border-marca bg-marca/10' : 'border-tinta/15 hover:border-tinta/40'}`}>
                          <input type="radio" name="bg" className="sr-only" checked={on} onChange={() => upd((n) => { n.background = { ...DEFAULT_BG, ...n.background, style: k } })} />
                          <b className="block text-tinta">{l.label}</b>
                          <span className="text-sm text-mudo">{l.hint}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <ImageInput label="Imagem de fundo própria (opcional)" folder="fundo" ratio="aspect-video" value={c.background?.image_url ?? ''} onChange={(u) => upd((n) => { n.background = { ...DEFAULT_BG, ...n.background, image_url: u } })} />
                  <Field label={`Quanto cobrir a imagem: ${c.background?.image_dim ?? DEFAULT_BG.image_dim}%`} hint="Cobrir mais deixa os textos mais fáceis de ler.">
                    <input type="range" min="50" max="95" className="w-full accent-marca" value={c.background?.image_dim ?? DEFAULT_BG.image_dim} onChange={(e) => upd((n) => { n.background = { ...DEFAULT_BG, ...n.background, image_dim: Number(e.target.value) } })} />
                  </Field>
                </div>
              </section>
            )}

            {tab === 'pagamento' && (
              <>
                <section className="panel space-y-5">
                  <div className="flex items-center gap-3"><Toggle checked={c.payments.pix.enabled} label="Pix" onChange={(v) => upd((n) => { n.payments.pix.enabled = v })} /><b className="text-tinta">Pix</b><span className="text-sm text-mudo">o cliente paga e você confirma no pedido</span></div>
                  {c.payments.pix.enabled && (
                    <div className="grid gap-4 border-l-2 border-ouro-claro pl-4 sm:grid-cols-2">
                      <Field label="Chave Pix"><input className="field" value={c.payments.pix.pix_key} onChange={(e) => upd((n) => { n.payments.pix.pix_key = e.target.value })} /></Field>
                      <Field label="Nome do recebedor"><input className="field" value={c.payments.pix.pix_name} onChange={(e) => upd((n) => { n.payments.pix.pix_name = e.target.value })} /></Field>
                      <Field label="Cidade do recebedor"><input className="field" value={c.payments.pix.pix_city} onChange={(e) => upd((n) => { n.payments.pix.pix_city = e.target.value })} /></Field>
                    </div>
                  )}
                  <div className="flex items-center gap-3"><Toggle checked={c.payments.na_entrega.enabled} label="Pagar na entrega ou retirada" onChange={(v) => upd((n) => { n.payments.na_entrega.enabled = v })} /><b className="text-tinta">Pagar na entrega ou retirada</b></div>
                </section>
                <section className="panel mt-5 space-y-3">
                  <h3 className="display text-2xl text-tinta">Estoque</h3>
                  <p className="text-sm text-mudo">A quantidade de cada produto você coloca em Produtos (dentro do produto) ou no menu Estoque.</p>
                  <Check checked={c.reserve_on_order} onChange={(v) => upd((n) => { n.reserve_on_order = v })}>Reservar o estoque assim que o pedido é feito (a baixa definitiva acontece quando o pagamento é confirmado)</Check>
                  <Field label="Avisar estoque baixo a partir de quantas unidades" className="max-w-xs"><input className="field" type="number" min="0" value={c.low_stock} onChange={(e) => upd((n) => { n.low_stock = Math.max(0, parseInt(e.target.value, 10) || 0) })} /></Field>
                </section>
              </>
            )}

            {tab === 'entrega' && (
              <>
                <section className="panel space-y-4">
                  <div className="flex items-center gap-3"><Toggle checked={c.delivery.entrega} label="Entrega" onChange={(v) => upd((n) => { n.delivery.entrega = v })} /><b className="text-tinta">Entrega em casa</b></div>
                  <div className="flex items-center gap-3"><Toggle checked={c.delivery.retirada} label="Retirada" onChange={(v) => upd((n) => { n.delivery.retirada = v })} /><b className="text-tinta">Retirada na loja</b></div>
                  {c.delivery.retirada && (
                    <div className="grid gap-4 border-l-2 border-ouro-claro pl-4 sm:grid-cols-2">
                      <Field label="Endereço de retirada"><textarea className="field" value={c.delivery.pickup_address} onChange={(e) => upd((n) => { n.delivery.pickup_address = e.target.value })} /></Field>
                      <Field label="Prazo / horário de retirada"><input className="field" placeholder="Ex.: pronto em 1 dia útil" value={c.delivery.pickup_estimate} onChange={(e) => upd((n) => { n.delivery.pickup_estimate = e.target.value })} /></Field>
                    </div>
                  )}
                </section>
                <Zones />
              </>
            )}

            {tab === 'textos' && (
              <section className="panel grid gap-4">
                <Field label="Sobre a loja" hint="Aparece em /p/sobre"><textarea className="field min-h-28" {...bind('about')} /></Field>
                <Field label="Política de troca e devolução" hint="Aparece no rodapé quando preenchida"><textarea className="field min-h-28" {...bind('exchange_policy')} /></Field>
                <Field label="Termos de uso"><textarea className="field min-h-28" {...bind('terms')} /></Field>
                <Field label="Política de privacidade"><textarea className="field min-h-28" {...bind('privacy')} /></Field>
              </section>
            )}

            {tab === 'equipe' && <Team me={session.user.id} />}

            {tab !== 'equipe' && (
              <div className="sticky bottom-0 -mx-4 mt-6 flex justify-end border-t border-tinta/10 bg-fundo/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
                <button className="btn btn-main" disabled={busy} onClick={save}>{busy && <Loader2 className="animate-spin" size={18} />} Salvar alterações</button>
              </div>
            )}
          </>
        )}
      </Load>
    </Page>
  )
}
