import { TabbedPage } from '../ui'
import Performance from './Performance'
import Providers from './Providers'
import Translations from './Translations'

/** System → Health: is the AI answering fast and without errors, and is every outside service (AI, payments, e-mail, sign-in, storage) set up. */
export default function Health() {
  return <TabbedPage title="Health" tabs={[{ id: 'speed', label: 'Speed & errors', view: Performance }, { id: 'services', label: 'Providers & services', view: Providers }, { id: 'translations', label: 'Website translations', view: Translations }]} />
}
