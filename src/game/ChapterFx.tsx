/**
 * Nouveau chapitre débloqué (après une promotion de rang) : la page
 * s'ouvre, les cases apparaissent une à une.
 */
import { useEffect } from 'react'
import { Continue } from '../fx/Continue'
import { usePhases, type FxProps } from '../fx/timing'
import { sound } from '../lib/feedback'
import { ChapterPage } from './StoryPanels'
import { CHAPTERS } from './story'

export function ChapterFx({ index, skip, reduced, onIdle, onClose }: FxProps & { index: number }) {
  const ch = CHAPTERS[index]
  const phase = usePhases([400 + ch.panels.length * 650], skip, reduced)
  useEffect(() => {
    if (!skip && !reduced) sound.page()
  }, [skip, reduced])
  useEffect(() => {
    if (phase >= 1) onIdle()
  }, [phase, onIdle])
  return (
    <div className="chapter-fx" onClick={(e) => e.stopPropagation()}>
      <span className="eyebrow chapter-new">Nouveau chapitre débloqué</span>
      <ChapterPage ch={ch} index={index} reduced={reduced || skip} stagger={0.65} />
      <Continue onClose={onClose} show={phase >= 1} label="Refermer le livre" />
    </div>
  )
}
