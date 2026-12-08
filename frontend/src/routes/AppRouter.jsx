import { createBrowserRouter, Navigate } from "react-router-dom";

import Planner from "../planner/Planner";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";

const tools = import.meta.glob('../planner/*/Page.jsx', { eager: true });
const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  { path: "/planner", element: <Planner />, children: [{index: true, element: <Navigate to="explore" replace />}, ...Object.entries(tools).map(([path, module]) => ({path: path.split("/")[2], Component: module.default}))] },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
]);

export default router;