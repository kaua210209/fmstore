export const money = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
export const dateTime = (v) => new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
export const date = (v) => new Date(String(v).length === 10 ? v + 'T12:00:00' : v).toLocaleDateString('pt-BR')

export const STATUS = {
  aguardando_confirmacao: 'Aguardando confirmação',
  aguardando_pagamento: 'Aguardando pagamento',
  pagamento_confirmado: 'Pagamento confirmado',
  em_preparacao: 'Em preparação',
  pronto: 'Pronto para envio ou retirada',
  enviado: 'Enviado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}
export const PAY_STATUS = { pendente: 'Pendente', confirmado: 'Confirmado', recusado: 'Recusado', cancelado: 'Cancelado', reembolsado: 'Reembolsado' }
export const PAY_METHOD = { pix: 'Pix', na_entrega: 'Pagar na entrega ou retirada' }
export const DELIVERY = { entrega: 'Entrega', retirada: 'Retirada' }

export function whatsappLink(number, text) {
  let n = String(number || '').replace(/\D/g, '')
  if (n.length === 10 || n.length === 11) n = '55' + n
  return `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}`
}

export const finalPrice = (p) => Number(p.promo_price ?? p.price)
export const available = (v) => (v.active ? Math.max(v.stock - v.reserved, 0) : 0)
export const productAvailable = (p) => p.active && (p.variants || []).some((v) => available(v) > 0)
