/**
 * Filets de sécurité : une erreur de rendu ne doit jamais laisser un écran noir.
 *
 * - `AppErrorBoundary` entoure toute l'application : en cas de plantage, il
 *   affiche un écran sobre qui rassure (les données sont intactes, elles sont
 *   dans IndexedDB), propose de réessayer, de recharger ou d'exporter une
 *   sauvegarde avant toute autre manipulation.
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

  /** Ferme tout ce qui est ouvert (fenêtre, animations, match) puis réaffiche. */
  retry = () => {
    useUI.setState({ modal: null, fx: [], workoutOpen: false })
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
          <div className="eyebrow">Erreur d’affichage</div>
          <h1 className="crash-title">Pause technique</h1>
          <p className="muted" style={{ marginTop: 12 }}>
            Un écran n’a pas pu s’afficher. Tes matchs, pesées et records sont enregistrés sur ce Mac : rien n’est perdu.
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
