import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UploadPage } from './pages/UploadPage';
import { ProgressPage } from './pages/ProgressPage';
import { DashboardPage } from './pages/DashboardPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UploadPage />} />
        <Route path="/analysis/:jobId" element={<ProgressPage />} />
        <Route path="/dashboard/:jobId" element={<DashboardPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
