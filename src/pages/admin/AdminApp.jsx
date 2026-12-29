import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { ConfirmProvider } from '../../components/admin/ui'
import { Loading } from '../../components/ui'
import AdminLayout from '../../layouts/AdminLayout'
import { Login, Recover, NewPassword } from './Login'
import Dashboard from './Dashboard'
import Products from './Products'
import ProductForm from './ProductForm'
import Stock from './Stock'
import Orders from './Orders'
import OrderDetail from './OrderDetail'
import Categories from './Categories'
import Attributes from './Attributes'
import HomeAdmin from './HomeAdmin'
import Reviews from './Reviews'
import Reports from './Reports'
import Settings from './Settings'

function Guard({ children }) {
  const { session, role, loading, logout } = useAuth()
  if (loading) return <Loading />
  if (!session) return <Navigate to="/admin/login" replace />
  if (!role) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="display mb-3 text-4xl text-tinta">Sem acesso ao painel</h1>
        <p className="mb-5 text-texto">Essa conta ({session.user.email}) não é de administrador. Peça ao dono da loja para liberar o acesso.</p>
        <button className="btn btn-dark" onClick={logout}>Sair</button>
      </div>
    )
  }
  return children
}

export default function AdminApp() {
  return (
    <ConfirmProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="recuperar" element={<Recover />} />
        <Route path="nova-senha" element={<NewPassword />} />
        <Route element={<Guard><AdminLayout /></Guard>}>
          <Route index element={<Dashboard />} />
          <Route path="produtos" element={<Products />} />
          <Route path="produtos/novo" element={<ProductForm />} />
          <Route path="produtos/:id" element={<ProductForm />} />
          <Route path="estoque" element={<Stock />} />
          <Route path="pedidos" element={<Orders />} />
          <Route path="pedidos/:id" element={<OrderDetail />} />
          <Route path="categorias" element={<Categories />} />
          <Route path="tamanhos-cores" element={<Attributes />} />
          <Route path="pagina-inicial" element={<HomeAdmin />} />
          <Route path="avaliacoes" element={<Reviews />} />
          <Route path="relatorios" element={<Reports />} />
          <Route path="configuracoes" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </ConfirmProvider>
  )
}
