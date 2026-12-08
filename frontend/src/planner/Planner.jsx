import { Link, NavLink, Outlet } from 'react-router-dom';
const modules = import.meta.glob('./*/Page.jsx', { eager: true });
const plannerRoutes = Object.entries(modules).map(([path, module]) => ({path: path.split('/')[1], Component: module.default}));
export default function Planner() {
  return <main className="planner" style={{maxWidth:1000,margin:'auto',padding:24,color:'#173b38'}}>
    <Link to="/">← TravelDesk home</Link><h1>Travel planning workspace</h1>
    <p>Explore sample trips and organize personal plans. No bookings or payments are submitted.</p>
    <nav aria-label="Planner tools" style={{display:'flex',flexWrap:'wrap',gap:16,marginBottom:24}}>
      {plannerRoutes.map(r => <NavLink key={r.path} to={r.path}>{r.path[0].toUpperCase()+r.path.slice(1)}</NavLink>)}
    </nav><Outlet />
  </main>;
}
