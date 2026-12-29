import { Link } from 'react-router-dom'
import { Empty } from '../components/ui'

export default function NotFound() {
  return (
    <Empty title="Essa página não existe">
      <Link to="/produtos" className="btn btn-main mt-3">Ver produtos</Link>
    </Empty>
  )
}
