import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnatomyProvider } from './context/AnatomyContext.jsx';
import ThreeCanvas       from './components/ThreeCanvas.jsx';
import LoadingOverlay    from './components/LoadingOverlay.jsx';
import Topbar            from './components/Topbar.jsx';
import WelcomePage       from './pages/WelcomePage.jsx';
import DashboardPage     from './pages/DashboardPage.jsx';
import OrganDetailPage   from './pages/OrganDetailPage.jsx';
import SimulationPage    from './pages/SimulationPage.jsx';
import ConnectedPage     from './pages/ConnectedSystemsPage.jsx';

function AppShell() {
  const loc = useLocation();
  const isWelcome = loc.pathname === '/';

  return (
    <div id="app-shell">
      {/* Three.js canvas always mounted behind everything */}
      <div id="canvas-layer">
        <ThreeCanvas />
      </div>

      {/* UI overlaid on top */}
      <div id="ui-layer">
        {!isWelcome && <Topbar />}
        <Routes>
          <Route path="/"           element={<WelcomePage />} />
          <Route path="/explore"    element={<DashboardPage />} />
          <Route path="/organ/:id"  element={<OrganDetailPage />} />
          <Route path="/sim/:id"    element={<SimulationPage />} />
          <Route path="/connected"  element={<ConnectedPage />} />
        </Routes>
      </div>

      <LoadingOverlay />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AnatomyProvider>
        <AppShell />
      </AnatomyProvider>
    </BrowserRouter>
  );
}
