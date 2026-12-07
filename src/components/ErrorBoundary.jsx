import { Component } from 'react'

/** Catches a page that failed to load (for example a new version was deployed while the app was open). */
export default class ErrorBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="center">
        <div className="login">
          <h1>oops</h1>
          <p>This page could not load. Check your internet, then reload.</p>
          <button className="big pinkbtn" onClick={() => window.location.reload()}>Reload</button>
        </div>
      </div>
    )
  }
}
