import { supportedChains } from '@/wagmi';

import { useAccount, useSwitchChain } from 'wagmi';

import { useCallback, useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

export interface UseChainIdReturn {
  // Current chain ID from URL
  chainId: number;
  // Chain object from wagmi config
  chain: (typeof supportedChains)[number] | undefined;
  // Whether the wallet is connected
  isConnected: boolean;
  // Whether the chain ID in URL is valid/supported
  isValidChain: boolean;
  // Whether wallet is on the same chain as URL
  isChainMismatch: boolean;
  // Switch to a different chain (updates URL and wallet)
  switchToChain: (chainId: number) => Promise<void>;
  // Get a path with the current chain ID
  getChainPath: (path: string) => string;
  // Chain ID from connected wallet
  walletChainId: number | undefined;
  // Add a custom chain to the wallet
  addChain: (chainId: number) => Promise<void>;
}

export function useChainId(): UseChainIdReturn {
  const params = useParams<{ chainId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { chain: walletChain, isConnected } = useAccount();
  const { switchChainAsync } = useSwitchChain();

  // Parse chain ID from URL params, default to first supported chain if not available
  const chainId = params.chainId ? parseInt(params.chainId, 10) : supportedChains[0].id;

  if (!params.chainId) {
    console.warn('[useChainId] No chain ID in URL params, defaulting to', supportedChains[0].id);
  }

  // Find the chain object from supported chains
  const chain = useMemo(() => {
    return supportedChains.find((c) => c.id === chainId);
  }, [chainId]);

  // Check if the chain ID is valid
  const isValidChain = chain !== undefined;

  // Check if wallet chain matches URL chain
  const isChainMismatch = walletChain ? walletChain.id !== chainId : false;

  // Wallet chain ID
  const walletChainId = walletChain?.id;

  // Add a custom chain to the wallet
  const addChain = useCallback(async (targetChainId: number) => {
    // Find the chain configuration
    const targetChain = supportedChains.find((c) => c.id === targetChainId);

    if (!targetChain) {
      throw new Error(`Chain ${targetChainId} is not supported`);
    }

    // Check if ethereum provider exists
    if (!window.ethereum) {
      throw new Error('No ethereum provider found. Please install a wallet extension.');
    }

    try {
      // Add the chain to the wallet
      await (
        window.ethereum as { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> }
      ).request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: `0x${targetChainId.toString(16)}`,
            chainName: targetChain.name,
            nativeCurrency: targetChain.nativeCurrency,
            rpcUrls: targetChain.rpcUrls.default.http,
            blockExplorerUrls: targetChain.blockExplorers?.default?.url
              ? [targetChain.blockExplorers.default.url]
              : undefined,
          },
        ],
      });

      console.log(`Successfully added chain ${targetChainId} (${targetChain.name}) to wallet`);
    } catch (error: unknown) {
      // Error code 4001 means user rejected the request
      if (error && typeof error === 'object' && 'code' in error && error.code === 4001) {
        console.log(`User rejected adding chain ${targetChainId} to wallet`);
      } else {
        console.error(`Failed to add chain ${targetChainId} to wallet:`, error);
      }
      throw error;
    }
  }, []);

  // Switch to a different chain
  const switchToChain = useCallback(
    async (newChainId: number) => {
      // Check if the new chain is supported
      const newChain = supportedChains.find((c) => c.id === newChainId);
      if (!newChain) {
        throw new Error(`Chain ${newChainId} is not supported`);
      }

      await switchChainAsync({ chainId: newChainId });

      // Build the new URL with the new chain ID
      const currentPath = location.pathname;
      const pathParts = currentPath.split('/');

      // Replace chain ID in path
      if (pathParts[1] && !isNaN(Number(pathParts[1]))) {
        pathParts[1] = newChainId.toString();
      } else {
        pathParts.splice(1, 0, newChainId.toString());
      }

      // TODO: remove address from path if present

      const newPath = pathParts.join('/');

      // Preserve query parameters (including referral)
      const currentSearch = location.search;
      let fullPath = currentSearch ? `${newPath}${currentSearch}` : newPath;

      // Remove any address from the path to avoid issues
      const addressIndex = fullPath.search(/0x[0-9a-fA-F]{40}/);
      if (addressIndex !== -1) {
        fullPath = fullPath.substring(0, addressIndex);
      }

      // Use React Router navigation instead of full page refresh
      // This keeps the SPA experience and prevents refresh loops
      // navigate(fullPath);
      (window as any).location = fullPath;

      // The wallet chain switch will be handled by the Header's useEffect
      // which detects the URL change and syncs the wallet accordingly
    },
    [location.pathname, location.search, navigate, switchChainAsync],
  );

  // Get a path with the current chain ID
  const getChainPath = useCallback(
    (path: string, preserveSearch = true) => {
      // chainId is guaranteed to be defined now
      const _chainId = chainId;

      // Handle empty path (home page)
      if (!path || path === '/') {
        const basePath = `/${_chainId}`;
        // Preserve only referral param for home page
        if (preserveSearch && location.search) {
          const params = new URLSearchParams(location.search);
          const referral = params.get('referral');
          return referral ? `${basePath}?referral=${referral}` : basePath;
        }
        return basePath;
      }

      // Remove leading slash if present
      const cleanPath = path.startsWith('/') ? path.substring(1) : path;

      // If path already includes a chain ID, replace it
      const pathParts = cleanPath.split('/');
      const firstPart = pathParts[0];

      // Check if first part is a number (chain ID)
      let finalPath: string;
      if (!isNaN(Number(firstPart))) {
        pathParts[0] = _chainId.toString();
        finalPath = '/' + pathParts.join('/');
      } else {
        // Otherwise, prepend chain ID
        finalPath = `/${_chainId}/${cleanPath}`;
      }

      // Intelligently preserve search params if requested
      if (preserveSearch && location.search) {
        const currentParams = new URLSearchParams(location.search);
        const newParams = new URLSearchParams();

        // Always preserve referral
        const referral = currentParams.get('referral');
        if (referral) {
          newParams.set('referral', referral);
        }

        // Extract page types more robustly
        const getPageType = (pathname: string): string | null => {
          // Remove leading slash and split
          const segments = pathname.replace(/^\//, '').split('/');

          // Find the first segment that's not a number (chainId)
          for (const segment of segments) {
            if (segment && isNaN(Number(segment))) {
              return segment;
            }
          }
          return null;
        };

        const currentPageType = getPageType(location.pathname);
        const targetPageType = getPageType(finalPath);

        // Define page-specific query parameters
        const pageSpecificParams: Record<string, string[]> = {
          deposit: ['tab'],
          // Add more page-specific params here as needed
          // swap: ['fromToken', 'toToken'],
          // portfolio: ['filter', 'sort'],
        };

        // Preserve page-specific params if staying on the same page type
        if (currentPageType && targetPageType && currentPageType === targetPageType) {
          const allowedParams = pageSpecificParams[currentPageType] || [];

          for (const param of allowedParams) {
            const value = currentParams.get(param);
            if (value) {
              newParams.set(param, value);
            }
          }
        }

        // Add any future universal params here (besides referral)
        // const universalParams = ['referral', 'theme', 'locale'];

        const searchString = newParams.toString();
        return searchString ? `${finalPath}?${searchString}` : finalPath;
      }

      return finalPath;
    },
    [chainId, location.search, location.pathname],
  );

  // Note: We don't auto-sync wallet chain with URL chain to avoid conflicts
  // Chain switching is handled explicitly through switchToChain function

  return {
    chainId,
    chain,
    isConnected,
    isValidChain,
    isChainMismatch,
    switchToChain,
    getChainPath,
    walletChainId,
    addChain,
  };
}
