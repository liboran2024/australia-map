import { lazy, Suspense } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import MainMapPage from "./pages/MainMapPage";

const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const FieldClassroomPage = lazy(() => import("./pages/CanberraPage"));

function LoadingScreen() {
  return <div className="loading-screen"><div className="loading-mark">AUS</div><p>正在载入地理资料…</p></div>;
}

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<MainMapPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/field/:siteId" element={<FieldClassroomPage />} />
          <Route path="/canberra" element={<Navigate to="/field/canberra" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
