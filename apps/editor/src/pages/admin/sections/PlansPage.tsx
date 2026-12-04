import { TabbedPage } from '../ui'
import Grants from './Grants'
import Subscriptions from './Subscriptions'

/** Money → Plans & subscriptions: who pays for what, and the plans the owner gives away. */
export default function PlansPage() {
  return <TabbedPage title="Plans & subscriptions" tabs={[{ id: 'subscriptions', label: 'Subscriptions', view: Subscriptions }, { id: 'grants', label: 'Granted plans', view: Grants }]} />
}
