import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="ticketbundle" title="Attraction ticket bundle" description="Estimate group admission and compare individual tickets with a bundle." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
