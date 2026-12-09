import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="parkingcost" title="Trip parking estimator" description="Compare hourly parking with daily caps and fixed-rate parking." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
