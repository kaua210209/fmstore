import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Backdrop from '../components/Backdrop'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useStore } from '../contexts/StoreContext'

export default function StoreLayout() {
  const { pathname, hash } = useLocation()
  const { settings, ready, refresh } = useStore()
  const first = useRef(true)

  // a cada página nova, busca o estoque e os preços atuais
  useEffect(() => {
    if (first.current) { first.current = false; return }
    refresh()
  }, [pathname]) // eslint-disable-line

  useEffect(() => { if (settings?.name) document.title = settings.name }, [settings?.name])

  useEffect(() => {
    if (!hash) { window.scrollTo(0, 0); return }
    // a loja carrega os dados antes de existirem as seções: tenta de novo até achar
    let tries = 0
    const go = () => {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      else if (tries++ < 20) setTimeout(go, 100)
    }
    go()
  }, [pathname, hash, ready])

  return (
    <div className="flex min-h-screen flex-col">
      <Backdrop />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
