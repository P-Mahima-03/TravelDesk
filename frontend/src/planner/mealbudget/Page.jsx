import Estimate from '../estimateShared/Estimate';
import { fields } from './fields';
import { calculate } from './model';
import { presets } from './presets';
import Guidance from './Guidance';
import './tool.css';
export default function Page() {
  return <Estimate slug="mealbudget" title="Meal budget planner" description="Estimate food costs for a group with included meals and contingency." fields={fields} calculate={calculate} presets={presets} Guidance={Guidance}/>;
}
