export const Chip = ({ active, disabled, children, ...p }) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={active}
    className={`min-h-11 min-w-11 rounded-md border px-3.5 font-display text-xl font-bold italic uppercase transition-colors ${
      active ? 'border-marca bg-marca text-fundo' : 'border-tinta/20 text-tinta hover:border-tinta/60'
    } ${disabled ? 'cursor-not-allowed border-tinta/10 text-mudo/40 line-through hover:border-tinta/10' : ''}`}
    {...p}
  >
    {children}
  </button>
)

export const ColorChip = ({ color, active, disabled, ...p }) => (
  <button
    type="button"
    disabled={disabled}
    aria-pressed={active}
    aria-label={color.name}
    title={color.name}
    className={`flex min-h-11 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-sm font-medium transition-colors ${
      active ? 'border-marca bg-marca/15 text-tinta' : 'border-tinta/20 text-tinta hover:border-tinta/60'
    } ${disabled ? 'cursor-not-allowed opacity-35' : ''}`}
    {...p}
  >
    <span className="h-7 w-7 rounded-full border border-tinta/30" style={{ background: color.hex || '#444' }} />
    {color.name}
  </button>
)

export function Stepper({ value, min = 1, max, onChange }) {
  const btn = 'grid h-11 w-11 place-items-center text-xl text-tinta hover:bg-tinta/10 disabled:opacity-30'
  return (
    <div className="inline-flex items-center rounded-md border border-tinta/20" role="group" aria-label="Quantidade">
      <button type="button" className={btn} disabled={value <= min} onClick={() => onChange(value - 1)} aria-label="Diminuir">−</button>
      <span className="w-10 text-center font-semibold text-tinta" aria-live="polite">{value}</span>
      <button type="button" className={btn} disabled={max != null && value >= max} onClick={() => onChange(value + 1)} aria-label="Aumentar">+</button>
    </div>
  )
}

export const uniqueBy = (arr, fn) => [...new Map(arr.map((x) => [fn(x), x])).values()]
