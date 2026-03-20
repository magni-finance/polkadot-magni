import { useChainId } from '@/hooks/useChainId';
import { ContractProvider } from '@/providers/ContractProvider';
import { PriceProvider } from '@/providers/PriceProvider';
import { DEFAULT_CHAIN } from '@/wagmi';

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

/**
 * Layout component that validates the chain ID and renders child routes
 * If the chain ID is invalid, redirects to the default chain
 * Also provides ContractProvider and PriceProvider context
 */
function ChainLayout() {
  const { isValidChain, chainId } = useChainId();

  // If the chain ID in the URL is not supported, redirect to default chain
  if (!isValidChain) {
    console.warn(`[ChainLayout] Invalid chain ID ${chainId}, redirecting to default chain ${DEFAULT_CHAIN.id}`);
    return <Navigate to={`/${DEFAULT_CHAIN.id}`} replace />;
  }

  // Render the matched child route with contract and price providers
  return (
    <ContractProvider>
      <PriceProvider>
        <Outlet />
      </PriceProvider>
    </ContractProvider>
  );
}

export default ChainLayout;
