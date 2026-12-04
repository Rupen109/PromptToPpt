import { TabbedPage } from '../ui'
import Cloud from './Cloud'
import Margin from './Margin'

/** Money → Cost & margin: what the AI costs against what customers pay, and the check against Google's own bill. */
export default function CostPage() {
  return <TabbedPage title="Cost & margin" tabs={[{ id: 'margin', label: 'Margin', view: Margin }, { id: 'google', label: 'Google bill check', view: Cloud }]} />
}
