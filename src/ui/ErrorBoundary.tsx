/**
 * Filets de sécurité : une erreur de rendu ne doit jamais laisser un écran noir.
 *
 * - `AppErrorBoundary` entoure toute l'application : en cas de plantage, il
 *   affiche un écran sobre qui rassure (les données sont intactes, elles sont
 *   dans IndexedDB), propose de réessayer, de recharger ou d'exporter une
 *   sauvegarde avant toute autre manipulation.
 * - `SilentBoundary` entoure les décors (scène 3D) : s'ils plantent (WebGL
 *   indisponible, pilote capricieux), on les retire sans gêner l'interface.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { backupFileName, exportBackup } from '../core/backup'
import { downloadText } from '../lib/notifications'
import { useStore } from '../store/useStore'
import { useUI } from '../store/ui'

interface State { error: Error | null }

export class AppErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Arétè — erreur d’affichage', error, info.componentStack)
  }

  /** Ferme tout ce qui est ouvert (feuille, célébration) puis réaffiche. */
  retry = () => {
    const ui = useUI.getState()
    ui.closeSheet()
    ui.endCelebration()
    this.setState({ error: null })
  }

  save = () => {
    const data = useStore.getState().data
    downloadText(backupFileName(), exportBackup(data), 'application/json')
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash" role="alert">
        <div className="crash-inner">
          <div className="eyebrow">Une colonne a vacillé</div>
          <h1 className="screen-title" style={{ marginTop: 8 }}>Le temple tient</h1>
          <p className="screen-sub" style={{ marginTop: 12 }}>
            Un écran n’a pas pu s’afficher. Tes séances, pesées et records sont enregistrés sur ton téléphone : rien n’est perdu.
          </p>
          <div className="col" style={{ gap: 10, marginTop: 24 }}>
            <button className="btn primary block" onClick={this.retry}>Réessayer</button>
            <button className="btn ghost block" onClick={() => location.reload()}>Recharger l’application</button>
            <button className="btn quiet block" onClick={this.save}>Télécharger une sauvegarde</button>
          </div>
          <details className="crash-details">
            <summary>Détail technique</summary>
            <code>{this.state.error.message}</code>
          </details>
        </div>
      </div>
    )
  }
}

export class SilentBoundary extends Component<{ children: ReactNode; onError?: (e: Error) => void }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.warn('Arétè — décor désactivé après une erreur', error)
    this.props.onError?.(error)
  }

  render() {
    return this.state.error ? null : this.props.children
  }
}
