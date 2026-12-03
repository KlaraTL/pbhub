import { Route, Routes } from "react-router-dom";
import Navigation from "./pages/partials/Navigation";
import MobileBottomNav from "./components/MobileBottomNav";

import { HomePage } from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import MyGamesPage from "./pages/MyGamesPage";
import ChatPage from "./pages/ChatPage";
import ProfilePage from "./pages/ProfilePage";

import ProtectedRoutes from "./components/auth/ProtectedRoutes";
import AdminRoutes from "./components/auth/AdminRoutes";
import LoginPage from "./pages/auth/LoginPage";
import AdminLoginPage from "./pages/auth/AdminLoginPage";
import SignupPage from "./pages/auth/SignUpPage";
import LogoutPage from "./pages/auth/LogoutPage";
import GameDetailsPage from "./pages/GameDetailsPage";
import CreateGamePage from "./pages/CreateGamePage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import Footer from "./pages/partials/Footer";

const App = () => {
    return (
        <div className="flex min-h-screen flex-col bg-[#0F1830]">
            <Navigation />

            <main className="w-full flex-1 overflow-x-hidden pb-20 md:pb-0">
                <Routes>
                    {/* Öppna sidor */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/utforska" element={<ExplorePage />} />
                    <Route path="/logga-in" element={<LoginPage />} />
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/skapa-konto" element={<SignupPage />} />
                    <Route path="/logga-ut" element={<LogoutPage />} />
                    <Route path="/games/:id" element={<GameDetailsPage />} />

                    {/* Skyddade sidor (kräver inloggning) */}
                    <Route element={<ProtectedRoutes />}>
                        <Route path="/skapa-spel" element={<CreateGamePage />} />
                        <Route path="/mina-spel" element={<MyGamesPage />} />
                        <Route path="/profil" element={<ProfilePage />} />
                        <Route path="/chatt" element={<ChatPage />} />
                        <Route path="/chat" element={<ChatPage />} />
                        <Route path="/chat/:id" element={<ChatPage />} />
                    </Route>

                    {/* Skyddade admin-sidor (kräver inloggning + rollen "admin") */}
                    <Route element={<AdminRoutes />}>
                        <Route path="/admin" element={<AdminDashboardPage />} />
                    </Route>

                    {/* Fallback om sidan inte finns */}
                    <Route path="*" element={<p className="py-10 text-center text-white">Sidan finns inte.</p>} />
                </Routes>
            </main>

            <Footer />
            <MobileBottomNav />
        </div>
    );
};

export default App;
