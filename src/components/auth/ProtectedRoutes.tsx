import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

// Släpper bara in inloggade i skyddade ruttgrupper. Andra skickas till inloggningssidan.
const ProtectedRoutes = () => {
    const { currentUser } = useAuth();
    const location = useLocation();

    if (!currentUser) {
        return (
            <Navigate
                to="/logga-in"
                state={{ from: `${location.pathname}${location.search}` }}
                replace
            />
        );
    }

    return <Outlet />;
};

export default ProtectedRoutes;