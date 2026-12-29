// Gera o "Pix copia e cola" (BR Code estático, padrão do Banco Central).
const f = (id, v) => id + String(v.length).padStart(2, '0') + v
const clean = (s, max) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9 ]/g, '').slice(0, max)

function crc16(s) {
  let c = 0xffff
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff
  }
  return c.toString(16).toUpperCase().padStart(4, '0')
}

export function pixCode({ key, name, city, amount, txid }) {
  const body =
    f('00', '01') +
    f('26', f('00', 'br.gov.bcb.pix') + f('01', key.trim())) +
    f('52', '0000') + f('53', '986') + f('54', Number(amount).toFixed(2)) + f('58', 'BR') +
    f('59', clean(name, 25)) + f('60', clean(city, 15)) +
    f('62', f('05', clean(txid, 25).replace(/ /g, '') || '***')) + '6304'
  return body + crc16(body)
}
