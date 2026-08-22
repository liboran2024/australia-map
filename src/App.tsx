import { HashRouter, Routes, Route } from "react-router-dom";
import MainMapPage from "./pages/MainMapPage";
import ProfilePage from "./pages/ProfilePage";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<MainMapPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
