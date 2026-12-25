import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AppProvider } from './context/AppContext'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.stack || error?.message || 'Unknown rendering error' }
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="grid min-h-screen place-items-center px-5 text-center">
          <div>
            <h1 className="text-2xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-stone-500">The page could not be loaded.</p>
            {import.meta.env.DEV && <pre role="alert" className="mx-auto mt-4 max-w-2xl overflow-auto rounded-xl border border-red-200 bg-red-50 p-4 text-left text-xs leading-5 text-red-900">{this.state.errorMessage}</pre>}
            <div className="mt-6 flex flex-wrap justify-center gap-3"><button className="btn-primary" onClick={() => window.location.reload()}>Reload page</button><button className="btn-ghost" onClick={() => window.location.assign('/')}>Go home</button></div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <BrowserRouter><AppProvider><App /></AppProvider></BrowserRouter>
  </ErrorBoundary>
)
