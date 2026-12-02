import { Component, type ErrorInfo, type ReactNode } from 'react'

/**
 * Keeps a failure in one part of the page inside that part. One slide object that cannot be drawn (a chart with odd data, a table a newer
 * version wrote) shows a quiet placeholder where it sits, and everything around it keeps working: the rest of the slide, the editor, the
 * slideshow. It tries again whenever `resetKey` changes (the object was edited, or undo brought the old one back).
 */
export class RenderGuard extends Component<{ resetKey: unknown; fallback: ReactNode; onError?: (error: Error, info: ErrorInfo) => void; children: ReactNode }, { failed: boolean; key: unknown }> {
  override state = { failed: false, key: this.props.resetKey }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  static getDerivedStateFromProps(props: { resetKey: unknown }, state: { failed: boolean; key: unknown }) {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    this.props.onError?.(error, info)
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
