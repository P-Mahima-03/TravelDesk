import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="insurancebudget" title="Insurance quote comparison" description="Compare two user-entered travel insurance premiums and excess amounts." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
