import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="connections" title="Connection time planner" description="Check the time available between two transport legs." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
