import { Navigate, Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { BarBackPage } from './pages/BarBackPage';
import { HomePage } from './pages/HomePage';
import { IceBinPage } from './pages/IceBinPage';
import { LastCallPage } from './pages/LastCallPage';
import { ParSheetPage } from './pages/ParSheetPage';
import { SpeedRailPage } from './pages/SpeedRailPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/par-sheet" element={<ParSheetPage />} />
      <Route path="/speed-rail" element={<SpeedRailPage />} />
      <Route path="/last-call" element={<LastCallPage />} />
      <Route path="/ice-bin" element={<IceBinPage />} />
      <Route path="/bar-back" element={<BarBackPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
