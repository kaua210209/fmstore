import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Faixa horizontal contínua (sem fim) controlada só pelo cliente:
 * arrasta com dedo ou mouse (com inércia), setas laterais e trackpad. Nunca avança sozinha.
 * A rolagem vertical da página continua livre (touch-action: pan-y).
 */
export default function DragCarousel({ children, gap = 16, label }) {
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean)
  const viewport = useRef(null)
  const setRef = useRef(null)
  const track = useRef(null)
  const s = useRef({ init: false, x: 0, vel: 0, drag: null, moved: false, suppress: false, raf: 0, last: 0, setW: 0, tween: null })
  const [reps, setReps] = useState(3)

  const paint = () => {
    const st = s.current
    if (!st.setW) return
    st.x = ((st.x % st.setW) + st.setW) % st.setW
    if (track.current) track.current.style.transform = `translate3d(${-st.x}px,0,0)`
  }

  const loop = useCallback((now) => {
    const st = s.current
    const dt = Math.min(now - (st.last || now), 50)
    st.last = now
    let active = false
    if (st.tween) {
      const k = Math.min((now - st.tween.t0) / st.tween.dur, 1)
      st.x = st.tween.from + (st.tween.to - st.tween.from) * (1 - Math.pow(1 - k, 3))
      if (k >= 1) st.tween = null
      active = true
    } else if (!st.drag && Math.abs(st.vel) > 0.02) {
      st.x += st.vel * dt
      st.vel *= Math.exp(-dt / 320)
      active = true
    }
    paint()
    if (active) st.raf = requestAnimationFrame(loop)
    else { st.raf = 0; st.last = 0 }
  }, [])

  const kick = useCallback(() => { if (!s.current.raf) s.current.raf = requestAnimationFrame(loop) }, [loop])

  const measure = useCallback(() => {
    const st = s.current
    if (!setRef.current || !viewport.current) return
    st.setW = setRef.current.offsetWidth
    if (!st.init && st.setW > 0) {
      // começa alinhado com o título da seção; a faixa dá a volta, então à esquerda aparece o fim da lista
      const vw = viewport.current.offsetWidth
      st.x = -(Math.max((vw - 1280) / 2, 0) + (vw < 640 ? 16 : 24))
      st.init = true
    }
    if (st.setW > 0) setReps(Math.max(2, Math.ceil(viewport.current.offsetWidth / st.setW) + 1))
    paint()
  }, [])

  useEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(viewport.current)
    ro.observe(setRef.current)
    return () => { ro.disconnect(); cancelAnimationFrame(s.current.raf) }
  }, [measure, items.length])

  // trackpad horizontal
  useEffect(() => {
    const el = viewport.current
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      s.current.tween = null
      s.current.x += e.deltaX
      s.current.vel = 0
      paint()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const st = s.current
    st.tween = null
    st.vel = 0
    st.moved = false
    st.drag = { id: e.pointerId, startX: e.clientX, startPos: st.x, lastX: e.clientX, lastT: performance.now() }
  }
  const move = (e) => {
    const st = s.current
    const d = st.drag
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.startX
    if (!st.moved) {
      if (Math.abs(dx) < 6) return
      st.moved = true
      viewport.current.setPointerCapture?.(e.pointerId)
    }
    const now = performance.now()
    const dt = Math.max(now - d.lastT, 1)
    st.vel = 0.75 * st.vel + 0.25 * (-(e.clientX - d.lastX) / dt)
    d.lastX = e.clientX
    d.lastT = now
    st.x = d.startPos - dx
    paint()
  }
  const up = (e) => {
    const st = s.current
    if (!st.drag || st.drag.id !== e.pointerId) return
    if (performance.now() - st.drag.lastT > 90) st.vel = 0
    st.drag = null
    if (st.moved) {
      st.suppress = true
      setTimeout(() => { st.suppress = false }, 0)
      kick()
    }
  }

  const step = (dir) => {
    const st = s.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = st.x
    st.vel = 0
    st.tween = { from, to: from + dir * viewport.current.offsetWidth * 0.8, t0: performance.now(), dur: reduce ? 1 : 520 }
    kick()
  }

  // foco por teclado: traz o card focado para a área visível
  const onFocus = (e) => {
    const v = viewport.current
    v.scrollLeft = 0
    const r = e.target.getBoundingClientRect()
    const vr = v.getBoundingClientRect()
    const st = s.current
    if (r.left < vr.left) st.x += r.left - vr.left - 24
    else if (r.right > vr.right) st.x += r.right - vr.right + 24
    paint()
  }

  if (!items.length) return null
  const arrow = 'absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-tinta/20 bg-fundo/80 text-tinta backdrop-blur transition hover:border-marca hover:bg-marca hover:text-fundo md:grid'
  return (
    <div className="group relative" role="region" aria-roledescription="carrossel" aria-label={label}>
      <button type="button" className={`${arrow} left-3`} onClick={() => step(-1)} aria-label="Ver anteriores"><ChevronLeft /></button>
      <button type="button" className={`${arrow} right-3`} onClick={() => step(1)} aria-label="Ver próximos"><ChevronRight /></button>
      <div
        ref={viewport}
        className="cursor-grab select-none overflow-hidden active:cursor-grabbing"
        style={{ touchAction: 'pan-y', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)', maskImage: 'linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent)' }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onClickCapture={(e) => { if (s.current.suppress) { e.preventDefault(); e.stopPropagation() } }}
        onDragStart={(e) => e.preventDefault()}
        onFocusCapture={onFocus}
      >
        <div ref={track} className="flex w-max will-change-transform">
          {Array.from({ length: reps }, (_, r) => (
            <div key={r} ref={r === 0 ? setRef : undefined} className="flex flex-none" style={{ gap, paddingRight: gap }} aria-hidden={r > 0 || undefined} inert={r > 0 || undefined}>
              {items}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
