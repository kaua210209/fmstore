import { useLook, useTheme } from '../lib/look'

const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.5'/></svg>\")"

// Fundo da loja. O tema (escuro com prata ou branco), os detalhes e a imagem própria vêm das Configurações do painel.
export default function Backdrop() {
  useTheme()
  const { art, image_url, image_dim } = useLook()
  const [s1, s2, s3] = art.slash
  const dark = art.theme === 'escuro'
  const tone = dark ? '217,218,221' : '201,164,106'
  const grey = dark ? '217,218,221' : '46,46,50'
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-fundo" aria-hidden="true">
      {image_url && (
        <>
          <img src={image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-fundo" style={{ opacity: image_dim / 100 }} />
        </>
      )}
      {art.glow > 0 && (
        <>
          <div className="absolute -left-[15%] -top-[20%] h-[70%] w-[60%] rounded-full" style={{ background: `radial-gradient(closest-side, rgba(${tone},${art.glow}), transparent)` }} />
          <div className="absolute -bottom-[25%] -right-[10%] h-[70%] w-[55%] rounded-full" style={{ background: `radial-gradient(closest-side, rgba(${tone},${art.glow * 0.7}), transparent)` }} />
        </>
      )}
      {s1 > 0 && (
        <>
          <div className="absolute -left-[10%] top-0 h-full w-[26%] -skew-x-[18deg]" style={{ background: `linear-gradient(180deg, rgba(${tone},${s1}), transparent 55%)` }} />
          <div className="absolute left-[32%] top-0 h-full w-[7%] -skew-x-[18deg]" style={{ background: `linear-gradient(180deg, rgba(${grey},${s2}), transparent 45%)` }} />
          <div className="absolute right-[8%] top-0 h-full w-[3%] -skew-x-[18deg]" style={{ background: `linear-gradient(180deg, rgba(${tone},${s3}), transparent 40%)` }} />
        </>
      )}
      {dark && <div className="absolute inset-0 opacity-[0.07] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />}
    </div>
  )
}
