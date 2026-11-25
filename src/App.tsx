import { Route, Routes } from "react-router-dom";
import Navigation from "./pages/partials/Navigation";

import { HomePage } from "./pages/HomePage";
import ExplorePage from "./pages/ExplorePage";
import MyGamesPage from "./pages/MyGamesPage";
import ChatPage from "./pages/ChatPage";
import ProfilePage from "./pages/ProfilePage";

import ProtectedRoutes from "./components/auth/ProtectedRoutes";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignUpPage";
import LogoutPage from "./pages/auth/LogoutPage";
import GameDetailsPage from "./pages/GameDetailsPage";
import CreateGamePage from "./pages/CreateGamePage";

const App = () => {
    return (
        <>
            <Navigation />

            <main className="min-h-screen w-full overflow-x-hidden">
                <Routes>
                    {/* Öppna sidor */}
                    <Route path="/" element={<HomePage />} />
                    <Route path="/utforska" element={<ExplorePage />} />
                    <Route path="/chatt" element={<ChatPage />} />
                    <Route path="/logga-in" element={<LoginPage />} />
                    <Route path="/skapa-konto" element={<SignupPage />} />
                    <Route path="/logga-ut" element={<LogoutPage />} />

                    <Route path="/games/:id" element={<GameDetailsPage />} />
                    <Route path="/skapa-spel" element={<CreateGamePage />} />

                    {/* Skyddade sidor (kräver inloggning) */}
                    <Route element={<ProtectedRoutes />}>
                        <Route path="/mina-spel" element={<MyGamesPage />} />
                        <Route path="/profil" element={<ProfilePage />} />
                    </Route>

                    {/* Fallback om sidan inte finns */}
                    <Route path="*" element={<p className="py-10 text-center">Sidan finns inte.</p>} />
                </Routes>
            </main>
        </>
    );
};

export default App;
