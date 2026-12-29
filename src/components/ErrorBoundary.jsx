import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.error(e) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="display text-4xl text-tinta">Algo deu errado</p>
        <p className="text-texto">Recarregue a página. Se continuar, fale com a loja pelo WhatsApp.</p>
        <button className="btn btn-main" onClick={() => location.reload()}>Recarregar</button>
      </div>
    )
  }
}
