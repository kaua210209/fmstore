import { useEffect } from 'react'
import { useStore } from '../contexts/StoreContext'

// Jeitos de fundo, escolhidos no painel (Configurações > Aparência).
export const LOOKS = {
  escuro: { label: 'Escuro com prata', hint: 'Fundo escuro com brilhos e faixas em prata, como era na Santa Store.', theme: 'escuro', glow: 0.16, slash: [0.2, 0.08, 0.16] },
  liso: { label: 'Branco liso', hint: 'Fundo branco, sem nenhum desenho. O mais limpo.', theme: 'claro', glow: 0, slash: [0, 0, 0] },
  detalhes: { label: 'Branco com detalhes', hint: 'Branco com faixas inclinadas bem discretas, em dourado e cinza.', theme: 'claro', glow: 0, slash: [0.16, 0.05, 0.12] },
}
export const DEFAULT_BG = { style: 'escuro', image_url: '', image_dim: 80 }

export function useLook() {
  const { settings } = useStore()
  const b = { ...DEFAULT_BG, ...(settings?.background || {}) }
  const style = LOOKS[b.style] ? b.style : DEFAULT_BG.style
  return { ...b, style, art: LOOKS[style] }
}

// Aplica o tema na página e lembra dele, para a próxima visita já abrir na cor certa.
export function useTheme() {
  const { art } = useLook()
  const { ready } = useStore()
  useEffect(() => {
    if (!ready) return
    document.documentElement.dataset.theme = art.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', art.theme === 'escuro' ? '#101013' : '#ffffff')
    try { localStorage.setItem('fm-theme', art.theme) } catch { /* sem armazenamento: tudo bem */ }
  }, [art.theme, ready])
}
