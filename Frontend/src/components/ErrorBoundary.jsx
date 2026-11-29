import { Component } from 'react'
export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() { return this.state.error ? <div className="error-state"><h2>Something went wrong</h2><p>{this.state.error.message}</p><button className="secondary-button" onClick={() => window.location.reload()}>Reload</button></div> : this.props.children }
}
