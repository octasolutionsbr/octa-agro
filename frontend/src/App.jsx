import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import ProducerAuth from './pages/ProducerAuth';
import CooperativeAuth from './pages/CooperativeAuth';
import CreditCooperativeLanding from './pages/CreditCooperativeLanding';
import CooperativeDashboard from './pages/CooperativeDashboard';
import FarmManager from './pages/FarmManager';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/cooperativas" element={<CreditCooperativeLanding />} />
        
        {/* Independent Login Routes */}
        <Route path="/auth" element={<ProducerAuth />} />
        <Route path="/cooperativas/auth" element={<CooperativeAuth />} />
        
        {/* Cooperative Dashboard (B2B) */}
        <Route path="/cooperativas/dashboard" element={<CooperativeDashboard />} />

        {/* Farmer Dashboard (B2C) */}
        <Route path="/dashboard" element={<FarmManager />} />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
