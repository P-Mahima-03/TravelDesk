import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="activities" title="Activity time planner" description="Check whether planned activities fit the available sightseeing window." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
