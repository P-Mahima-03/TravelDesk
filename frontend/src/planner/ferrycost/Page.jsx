import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="ferrycost" title="Ferry crossing budget" description="Estimate passenger, vehicle and cabin charges for ferry crossings." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
