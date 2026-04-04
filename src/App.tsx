import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import JurusanPage from "@/pages/JurusanPage";
import KelasPage from "@/pages/KelasPage";
import MapelPage from "@/pages/MapelPage";
import JadwalPage from "@/pages/JadwalPage";
import AbsensiPage from "@/pages/AbsensiPage";
import PerizinanPage from "@/pages/PerizinanPage";
import LaporanPage from "@/pages/LaporanPage";
import ScanAbsensiPage from "@/pages/ScanAbsensiPage";
import TahunAjaranPage from "@/pages/TahunAjaranPage";
import GuruPage from "@/pages/GuruPage";
import SiswaPage from "@/pages/SiswaPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />

            <Route
              path="/dashboard/*"
              element={
                <ProtectedRoute>
                  <DashboardLayout>
                    <Routes>
                      <Route index element={<DashboardPage />} />
                      {/* Data Master */}
                      <Route path="jurusan" element={<JurusanPage />} />
                      <Route path="kelas" element={<KelasPage />} />
                      <Route path="mapel" element={<MapelPage />} />
                      <Route path="tahun-ajaran" element={<TahunAjaranPage />} />
                      <Route path="guru" element={<GuruPage />} />
                      <Route path="siswa" element={<SiswaPage />} />
                      {/* Jadwal */}
                      <Route path="jadwal" element={<JadwalPage />} />
                      <Route path="jadwal-saya" element={<JadwalPage />} />
                      {/* Absensi */}
                      <Route path="absensi" element={<AbsensiPage />} />
                      <Route path="absensi-mapel" element={<AbsensiPage />} />
                      <Route path="scan" element={<ScanAbsensiPage />} />
                      {/* Perizinan */}
                      <Route path="perizinan" element={<PerizinanPage />} />
                      {/* Laporan */}
                      <Route path="laporan" element={<LaporanPage />} />
                      <Route path="riwayat" element={<LaporanPage />} />
                    </Routes>
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
