import { Link } from 'react-router-dom'
import { money, finalPrice, productAvailable } from '../lib/format'

export const Photo = ({ src, alt, className = '' }) =>
  src ? (
    <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} className={`h-full w-full object-cover ${className}`} />
  ) : (
    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-linha to-painel font-display text-3xl font-extrabold italic text-tinta/15">FM</div>
  )

export const Badge = ({ children, tone = 'red' }) => (
  <span className={`px-2.5 py-1 font-display text-sm font-bold italic uppercase leading-none ${tone === 'red' ? 'bg-ouro text-fundo' : 'bg-tinta text-fundo'}`} style={{ clipPath: 'polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)' }}>
    {children}
  </span>
)

export const discountPct = (p) => (p.promo_price != null ? Math.round((1 - Number(p.promo_price) / Number(p.price)) * 100) : 0)

export function Price({ product, className = '', onDark = false }) {
  const promo = product.promo_price != null
  return (
    <span className={`flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span className={`font-bold ${onDark ? 'text-white' : 'text-tinta'}`}>{money(finalPrice(product))}</span>
      {promo && <s className={`text-sm ${onDark ? 'text-white/70' : 'text-mudo'}`}>{money(product.price)}</s>}
    </span>
  )
}

export default function ProductCard({ product }) {
  const av = productAvailable(product)
  return (
    <Link to={`/produto/${product.id}`} className="group block">
      <div className="corte relative aspect-[3/4] overflow-hidden bg-painel">
        <Photo src={product.images[0]?.url} alt={product.name} className="transition duration-500 group-hover:scale-[1.04]" />
        <div className="absolute left-0 top-3 flex flex-col items-start gap-1.5">
          {product.is_new && <Badge>Novidade</Badge>}
          {product.promo_price != null && <Badge tone="white">-{discountPct(product)}%</Badge>}
        </div>
        {!av && <div className="absolute inset-0 grid place-items-center bg-black/65 font-display text-2xl font-bold italic uppercase text-white">Esgotado</div>}
      </div>
      <h3 className="mt-3 line-clamp-2 font-medium leading-snug text-tinta group-hover:text-ouro">{product.name}</h3>
      <Price product={product} className="mt-1" />
    </Link>
  )
}
