import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

export default function CustomerRoute() {
  const token = useSelector((state) => state.customerAuth.token);
  const location = useLocation();
  return token ? <Outlet /> : <Navigate to="/customer/login" replace state={{ from: { pathname: location.pathname, state: location.state } }} />;
}
