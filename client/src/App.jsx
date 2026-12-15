import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import Home from "./pages/Home.jsx";
import Plants from "./pages/Plants.jsx";
import CareGuide from "./pages/CareGuide.jsx";
import Community from "./pages/Community.jsx";
import About from "./pages/About.jsx";
import MyGarden from "./pages/MyGarden.jsx";
import PlantDoctor from "./pages/PlantDoctor.jsx";
import Matchmaker from "./pages/Matchmaker.jsx";
import { useAuth } from "./context/AuthContext.jsx";

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/" element={!loading && user ? <Navigate to="/home" replace /> : <AuthPage />} />
      <Route element={<Layout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/plants" element={<Plants />} />
        <Route path="/care-guide" element={<CareGuide />} />
        <Route path="/care-guide/:slug" element={<CareGuide />} />
        <Route path="/garden" element={<MyGarden />} />
        <Route path="/doctor" element={<PlantDoctor />} />
        <Route path="/matchmaker" element={<Matchmaker />} />
        <Route path="/community" element={<Community />} />
        <Route path="/about" element={<About />} />
      </Route>
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}
