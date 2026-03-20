import ChainLayout from '@/components/ChainLayout';
import Header from '@/components/Header';
import { ToastContainer } from '@/components/Notification';
import { RedirectWithParams } from '@/components/RedirectWithParams';
import { useReferral } from '@/hooks/useReferral';
// Pages
import HomePage from '@/pages';
import DepositPage from '@/pages/deposit';
import StrategyDetailPage from '@/pages/deposit/[cauldronAddress]';
import Faucet from '@/pages/faucet';
import NotificationDemo from '@/pages/notification-demo';
import PortfolioPage from '@/pages/portfolio';
import SwapPage from '@/pages/swap';
import CauldronList from '@/pages/test-cauldron';
import { DEFAULT_CHAIN } from '@/wagmi';

import React from 'react';
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';

// Default chain ID - use from URL, never from wallet
const DEFAULT_CHAIN_ID = DEFAULT_CHAIN.id;

// Layout component that wraps all pages with Header
function Layout({ children }: { children: React.ReactNode }) {
  // Initialize referral tracking
  useReferral();

  return (
    <div className="min-h-screen px-4 sm:px-6 md:px-8 lg:px-12 xl:px-14">
      <Header />
      <div className="w-full max-w-[1440px] mx-auto">{children}</div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <Routes>
        {/* Exact root match - redirect to default chain */}
        <Route path="/" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}`} />} />

        {/* Nested routes under chainId with validation */}
        <Route
          path="/:chainId"
          element={
            <Layout>
              <ChainLayout />
            </Layout>
          }
        >
          <Route index element={<HomePage />} />
          <Route path="deposit" element={<DepositPage />} />
          <Route path="deposit/:cauldronAddress" element={<StrategyDetailPage />} />
          <Route path="swap" element={<SwapPage />} />
          <Route path="portfolio" element={<PortfolioPage />} />
          <Route path="faucet" element={<Faucet />} />
          <Route path="test-cauldron" element={<CauldronList />} />
          <Route path="notification-demo" element={<NotificationDemo />} />
        </Route>

        {/* Legacy redirects for paths without chain ID */}
        <Route path="/deposit" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/deposit`} />} />
        <Route path="/deposit/*" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/deposit`} />} />
        <Route path="/swap" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/swap`} />} />
        <Route path="/portfolio" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/portfolio`} />} />
        <Route path="/faucet" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/faucet`} />} />
        <Route path="/test-cauldron" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/test-cauldron`} />} />
        <Route
          path="/notification-demo"
          element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}/notification-demo`} />}
        />

        {/* Catch-all route - redirect to default chain */}
        <Route path="*" element={<RedirectWithParams to={`/${DEFAULT_CHAIN_ID}`} />} />
      </Routes>
      <ToastContainer />
    </Router>
  );
}

export default App;
