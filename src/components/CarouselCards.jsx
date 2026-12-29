import { Link } from 'react-router-dom'
import { BadgeCheck } from 'lucide-react'
import { Photo, Badge, Price, discountPct } from './ProductCard'
import { Stars } from './ui'
import { date } from '../lib/format'

// Card vertical da faixa de destaques (proporção 3:4, como na referência).
export function FeaturedCard({ product, image }) {
  return (
    <Link to={`/produto/${product.id}`} draggable={false} className="group relative block aspect-[3/4] w-[62vw] max-w-[280px] overflow-hidden rounded-xl border border-tinta/15 bg-painel sm:w-[250px] lg:w-[280px]">
      <Photo src={image || product.images[0]?.url} alt={product.name} className="transition duration-700 group-hover:scale-105" />
      <div className="absolute left-0 top-3 flex flex-col items-start gap-1.5">
        {product.is_new && <Badge>Novidade</Badge>}
        {product.promo_price != null && <Badge tone="white">-{discountPct(product)}%</Badge>}
      </div>
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 pb-4 pt-16">
        <h3 className="display line-clamp-2 text-2xl text-white">{product.name}</h3>
        <Price product={product} className="mt-1 text-sm" onDark />
      </div>
    </Link>
  )
}

export function ReviewCard({ review, productName, productId }) {
  return (
    <article className="flex min-h-[260px] w-[80vw] max-w-[340px] flex-col rounded-xl border border-tinta/10 bg-painel p-5 sm:w-[340px]">
      <div className="flex items-center justify-between gap-3">
        <Stars value={review.rating} />
        {review.verified && <span className="flex items-center gap-1 text-xs font-medium text-texto"><BadgeCheck size={16} className="text-ouro" /> Compra verificada</span>}
      </div>
      <p className="mt-4 line-clamp-6 flex-1 leading-relaxed text-tinta">“{review.body}”</p>
      <div className="mt-5 flex items-center gap-3 border-t border-tinta/10 pt-4">
        {review.photo_url ? (
          <img src={review.photo_url} alt="" loading="lazy" draggable={false} className="h-12 w-12 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-marca font-display text-xl font-bold italic text-fundo">{review.customer_name.trim()[0]?.toUpperCase()}</span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold text-tinta">{review.customer_name}</p>
          <p className="truncate text-sm text-mudo">
            {productName && <Link to={`/produto/${productId}`} draggable={false} className="hover:text-tinta">{productName} · </Link>}
            {date(review.review_date)}
          </p>
        </div>
      </div>
    </article>
  )
}

export function CategoryCard({ category }) {
  return (
    <Link to={`/produtos?categoria=${category.id}`} draggable={false} className="group corte relative block aspect-[4/5] overflow-hidden bg-painel">
      <Photo src={category.image_url} alt="" className="transition duration-700 group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4">
        <h3 className="display text-3xl text-white sm:text-4xl">{category.name}</h3>
        <span className="mt-1 block h-1 w-10 -skew-x-[18deg] bg-ouro-claro transition-all group-hover:w-20" />
      </div>
    </Link>
  )
}
