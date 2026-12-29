import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { configured } from './lib/supabase'
import { StoreProvider } from './contexts/StoreContext'
import { CartProvider } from './contexts/CartContext'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './components/Toast'
import StoreLayout from './layouts/StoreLayout'
import Home from './pages/Home'
import Catalog from './pages/Catalog'
import ProductPage from './pages/ProductPage'
import CartPage from './pages/CartPage'
import Checkout from './pages/Checkout'
import OrderPage from './pages/OrderPage'
import InfoPage from './pages/InfoPage'
import NotFound from './pages/NotFound'
import { Loading } from './components/ui'

const Admin = lazy(() => import('./pages/admin/AdminApp'))

function NotConfigured() {
  return (
    <div className="mx-auto max-w-xl p-8 text-texto">
      <h1 className="display mb-4 text-4xl text-tinta">Falta conectar o Supabase</h1>
      <p className="mb-3">Crie o arquivo <code className="rounded bg-painel px-1.5 py-0.5">.env</code> na raiz do projeto com:</p>
      <pre className="overflow-x-auto rounded-lg bg-painel p-4 text-sm">{`VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co\nVITE_SUPABASE_ANON_KEY=sua-chave-anon`}</pre>
      <p className="mt-3 text-mudo">O passo a passo completo está no arquivo LEIA-ME.md.</p>
    </div>
  )
}

export default function App() {
  if (!configured) return <NotConfigured />
  return (
    <ToastProvider>
      <StoreProvider>
        <CartProvider>
          <Routes>
            <Route element={<StoreLayout />}>
              <Route index element={<Home />} />
              <Route path="produtos" element={<Catalog />} />
              <Route path="produto/:id" element={<ProductPage />} />
              <Route path="carrinho" element={<CartPage />} />
              <Route path="checkout" element={<Checkout />} />
              <Route path="pedido/:token" element={<OrderPage />} />
              <Route path="p/:key" element={<InfoPage />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route
              path="admin/*"
              element={
                <AuthProvider>
                  <Suspense fallback={<Loading />}>
                    <Admin />
                  </Suspense>
                </AuthProvider>
              }
            />
            <Route path="painel" element={<Navigate to="/admin" replace />} />
          </Routes>
        </CartProvider>
      </StoreProvider>
    </ToastProvider>
  )
}
