import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="laundryplan" title="Travel laundry planner" description="Plan wash loads and compare hotel laundry with self-service washing." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
