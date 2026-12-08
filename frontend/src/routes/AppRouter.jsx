import { createBrowserRouter } from "react-router-dom";

import Home from "../pages/Home";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Destinations from "../pages/Destinations";
import Packages from "../pages/Packages";
import PackageDetails from "../pages/PackageDetails";
import PackageManagement from "../pages/PackageManagement";
import Bookings from "../pages/Bookings";
import AdminReviewManagement from "../components/AdminReviewManagement";
import ProtectedRoute from "../components/ProtectedRoute";
import AdminDashboard from "../pages/AdminDashboard";
import SupportTicketManagement from "../components/SupportTicketManagement";
import UserProfile from "../pages/UserProfile";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Home />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/destinations",
    element: <Destinations />,
  },
  {
    path: "/packages",
    element: <Packages />,
  },
  {
    path: "/packages/:id",
    element: <PackageDetails />,
  },
  {
    path: "/packages/manage",
    element: <PackageManagement />,
  },
  {
    path: "/bookings",
    element: (
      <ProtectedRoute>
        <Bookings />
      </ProtectedRoute>
    ),
  },
  {
  path: "/admin/dashboard",
  element: (
    <ProtectedRoute>
      <AdminDashboard />
    </ProtectedRoute>
  ),
},
  {
    path: "/reviews/manage",
    element: (
      <ProtectedRoute>
        <AdminReviewManagement />
      </ProtectedRoute>
    ),
  },
  {
    path: "/support/tickets",
    element: (
      <ProtectedRoute>
        <SupportTicketManagement />
      </ProtectedRoute>
    ),
  },
  {
    path: "/profile",
    element: (
      <ProtectedRoute>
        <UserProfile />
      </ProtectedRoute>
    ),
  },
]);

export default router;
