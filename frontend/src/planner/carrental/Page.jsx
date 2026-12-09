import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="carrental" title="Car rental cost planner" description="Compare the full estimated rental cost with a spending limit." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
