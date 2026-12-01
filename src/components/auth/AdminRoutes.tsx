import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../../hooks/useAuth";

// Släpper bara in användare med rollen "admin" i skyddade admin-ruttgrupper.
const AdminRoutes = () => {
    const { currentUser, role, isProfileLoading } = useAuth();

    if (isProfileLoading || (currentUser && role === null)) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#0F1830] text-[#A3AEC4]">
                Kontrollerar behörighet …
            </div>
        );
    }

    if (!currentUser) {
        return <Navigate to="/admin/login" replace />;
    }

    if (role !== "admin") {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default AdminRoutes;