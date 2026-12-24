import { TabbedPage } from '../ui'
import ConnectedApps from './ConnectedApps'
import FreeTools from './FreeTools'
import Morph from './Morph'
import Presentations from './Presentations'

/** Product → Presentations: what people make, how Morph templates are matched to their topics, and which free tools get used, and use from Claude and ChatGPT. */
export default function PresentationsPage() {
  return <TabbedPage title="Presentations" tabs={[{ id: 'decks', label: 'Decks', view: Presentations }, { id: 'morph', label: 'Morph matches', view: Morph }, { id: 'free-tools', label: 'Free tools', view: FreeTools }, { id: 'connected-apps', label: 'Connected apps', view: ConnectedApps }]} />
}
