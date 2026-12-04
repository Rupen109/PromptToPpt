import { TabbedPage } from '../ui'
import Morph from './Morph'
import Presentations from './Presentations'

/** Product → Presentations: what people make, and how Morph templates are matched to their topics. */
export default function PresentationsPage() {
  return <TabbedPage title="Presentations" tabs={[{ id: 'decks', label: 'Decks', view: Presentations }, { id: 'morph', label: 'Morph matches', view: Morph }]} />
}
