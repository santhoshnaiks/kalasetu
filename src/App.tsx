import React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ArtisansPage } from './pages/ArtisansPage';
import { WorkshopsPage } from './pages/WorkshopsPage';
import { ArtisanDashboardPage } from './pages/ArtisanDashboardPage';
import { BuyerAccountPage } from './pages/BuyerAccountPage';
import { AdminPage } from './pages/AdminPage';

const STANDALONE_PATHS = new Set([
  '/',
  '/index.html',
  '/login',
  '/login.html',
  '/register',
  '/register.html',
  '/forgot-password',
  '/forgot-password.html',
]);

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isStandalone = STANDALONE_PATHS.has(pathname);

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      {!isStandalone && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/index.html" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login.html" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register.html" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/forgot-password.html" element={<ForgotPasswordPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/craft/:id" element={<ProductDetailPage />} />
          <Route path="/artisans" element={<ArtisansPage />} />
          <Route path="/workshops" element={<WorkshopsPage />} />
          <Route path="/my-account" element={<BuyerAccountPage />} />
          <Route path="/artisan-dashboard" element={<ArtisanDashboardPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
      {!isStandalone && <Footer />}
      <CartDrawer />
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppShell />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
