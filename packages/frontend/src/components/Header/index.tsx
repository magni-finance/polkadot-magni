import lineSvg from '@/assets/icons/divider.svg';
import mobileMenuButtonSvg from '@/assets/icons/mobile-menu-button.svg';
import { DISABLE_FAUCET, DISABLE_TEST_PAGE } from '@/config';
import { useChainId } from '@/hooks/useChainId';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { supportedChains } from '@/wagmi';

import { useAccount, useChains, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';

import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import React, { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';

import logoSvg from './group-60.svg';

interface NavItem {
  label: string;
  path: string;
  disabled?: boolean;
}

const Header: React.FC = () => {
  const queryClient = useQueryClient();
  const { address, isConnected, chain: walletChain } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const isMobile = useIsMobile();

  const { chainId, chain, switchToChain, getChainPath, isChainMismatch, addChain } = useChainId();
  const [showChainSelector, setShowChainSelector] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [autoSwitched, setAutoSwitched] = useState(false);

  // Refs for click-outside detection
  const desktopDropdownRef = useRef<HTMLDivElement>(null);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);

  // Check if wallet is connected to an unsupported network
  const isUnsupportedNetwork = isConnected && walletChain && !supportedChains.some((c) => c.id === walletChain.id);

  // Click-outside detection to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Check if click is outside desktop dropdown
      if (desktopDropdownRef.current && !desktopDropdownRef.current.contains(event.target as Node)) {
        setShowChainSelector(false);
      }

      // Check if click is outside mobile dropdown (when in mobile menu)
      if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(event.target as Node)) {
        setShowChainSelector(false);
      }
    };

    // Add event listener when dropdown is open
    if (showChainSelector) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showChainSelector]);

  // Auto-switch wallet chain when URL chainId changes
  // This is a fallback for when URL changes from external sources
  useEffect(() => {
    // Only switch wallet chain if:
    // 1. Wallet is connected
    // 2. We have a valid chainId from URL
    // 3. Wallet chain exists and doesn't match URL
    // 4. The URL chain is supported (chain is not undefined)
    // 5. Not on an unsupported network
    if (
      isConnected &&
      chainId &&
      walletChain &&
      walletChain.id !== chainId &&
      chain && // This ensures the URL chain is supported
      !isUnsupportedNetwork &&
      !autoSwitched
    ) {
      console.log(`Detected chainId change from ${walletChain.id} to ${chainId}, auto-switching wallet chain...`);

      // Add a small delay to avoid conflicts with manual switching
      const timer = setTimeout(() => {
        console.log(`Auto-syncing wallet from chain ${walletChain.id} to URL chain ${chainId}`);

        const performSwitch = async () => {
          try {
            if (switchToChain) {
              await switchToChain(chainId);
              console.log(`Successfully auto-synced wallet to chain ${chainId}`);
              queryClient.refetchQueries();
              setAutoSwitched(true); // Prevent further auto-switch attempts
            } else {
              console.error('switchToChain function is not available');
            }
          } catch (error: any) {
            console.error(`Failed to auto-sync wallet to chain ${chainId}:`, error);

            // If the chain is not in wallet, try to add it
            if (error?.code === 4902 || error?.message?.includes('Unrecognized chain')) {
              try {
                // Use the centralized addChain function
                await addChain(chainId);

                // After adding, try switching again
                await switchToChain(chainId);
                console.log(`Successfully added and auto-synced to chain ${chainId}`);
                queryClient.refetchQueries();
                setAutoSwitched(true); // Prevent further auto-switch attempts
              } catch (addError) {
                console.error(`Failed to add chain ${chainId} to wallet:`, addError);
              }
            }
          }
        };

        performSwitch();
      }, 500); // Small delay to avoid race conditions

      return () => clearTimeout(timer);
    }
  }, [
    isConnected,
    chainId,
    walletChain,
    chain,
    isUnsupportedNetwork,
    switchToChain,
    queryClient,
    autoSwitched,
    addChain,
  ]);

  const navItems: NavItem[] = [
    { label: 'Deposit', path: getChainPath('deposit') },
    { label: 'Swap', path: getChainPath('swap') },
    { label: 'Farm', path: getChainPath('farm'), disabled: true }, // TODO: implement Farm page
    { label: 'Portfolio', path: getChainPath('portfolio') },
    { label: 'Faucet', path: getChainPath('faucet'), disabled: DISABLE_FAUCET },
    { label: 'Test Page', path: getChainPath('test-cauldron'), disabled: DISABLE_TEST_PAGE },
  ];

  const formatAddress = (addr: string) => {
    // Format as 0xXXXX...XXXX (showing first 6 chars and last 4 chars)
    const start = addr.substring(0, 6);
    const end = addr.substring(addr.length - 4);
    return `${start}...${end}`;
  };

  const handleWalletConnectClick = async () => {
    if (isConnected) {
      disconnect();
    } else {
      // Connect the wallet and switch to URL chain if needed
      connect(
        { connector: connectors[0] }, // TODO: use a specific connector if needed
        {
          onSuccess: async (data) => {
            console.log('Wallet connected successfully', data);

            // After successful connection, check if we need to switch chains
            // The connected chain might not match the URL chain
            if (chainId && data.chainId !== chainId && switchToChain) {
              console.log(`Wallet connected to chain ${data.chainId}, switching to URL chain ${chainId}`);

              // Switch to the chain from URL
              try {
                await switchToChain(chainId);
                console.log(`Successfully switched to chain ${chainId} after connection`);
                queryClient.refetchQueries();
              } catch (error) {
                console.error(`Failed to switch to chain ${chainId} after connection:`, error);
                // User might have rejected the switch, they can manually switch later
              }
            }
          },
          onError: (error) => {
            console.error('Failed to connect wallet:', error);
          },
        },
      );
    }
  };

  const handleChainSwitch = async (newChainId: number) => {
    try {
      // Update the URL (this will trigger navigation)
      await switchToChain(newChainId);

      // If wallet is connected, also switch the wallet chain directly
      // Don't rely only on useEffect as it might not trigger immediately
      if (isConnected && switchToChain) {
        try {
          // Find the target chain configuration
          const targetChain = supportedChains.find((c) => c.id === newChainId);

          if (!targetChain) {
            console.error(`Chain ${newChainId} not found in supported chains`);
            return;
          }

          // Try to switch to the chain
          // If the chain doesn't exist in the wallet, this will prompt to add it
          await switchToChain(newChainId);
          console.log(`Wallet switched to chain ${newChainId}`);
          queryClient.refetchQueries();
        } catch (walletError: any) {
          console.error(`Failed to switch wallet chain to ${newChainId}:`, walletError);

          // If the error is because the chain is not added to wallet, try to add it
          // This typically happens with localhost or custom chains
          if (walletError?.code === 4902 || walletError?.message?.includes('Unrecognized chain')) {
            console.log(`Chain ${newChainId} not found in wallet, attempting to add it...`);

            try {
              // Use the centralized addChain function
              await addChain(newChainId);

              // After adding, try to switch again
              await switchToChain(newChainId);
              console.log(`Successfully added and switched to chain ${newChainId}`);
              queryClient.refetchQueries();
            } catch (addError) {
              console.error(`Failed to add chain ${newChainId} to wallet:`, addError);
            }
          }
          // Continue even if wallet switch fails - user can retry
        }
      }

      setShowChainSelector(false);
    } catch (error) {
      console.error('Failed to switch chain:', error);
      // Keep dropdown open on error so user can try again
    }
  };

  return (
    <header className="relative">
      <div className="flex items-center justify-between h-12 md:h-24 mb-2">
        {/* Logo */}
        <NavLink to={getChainPath('')}>
          <img src={logoSvg} alt="Logo" className="h-6 md:h-8 w-auto" />
        </NavLink>

        {/* Desktop Navigation - Hidden on Mobile */}
        {!isMobile && (
          <div className="flex items-center gap-4 lg:gap-8">
            {/* Navigation */}
            <nav className="flex items-center">
              {navItems
                .filter((v) => !v.disabled)
                .map((item, index) => (
                  <React.Fragment key={item.path}>
                    {index > 0 && <img src={lineSvg} alt="Separator" className="h-5" />}
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        clsx(
                          'px-4 lg:px-8 text-sm lg:text-base transition-colors duration-200',
                          isActive ? 'text-white font-medium' : 'text-[#999999] font-normal hover:text-gray-200',
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  </React.Fragment>
                ))}
            </nav>

            {/* Chain Selector */}
            <div className="relative" ref={desktopDropdownRef}>
              <button
                onClick={() => setShowChainSelector(!showChainSelector)}
                className={clsx(
                  'flex items-center gap-2 px-3 py-2 rounded-xl',
                  'text-sm lg:text-base font-medium transition-colors duration-200',
                  'focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black',
                  isChainMismatch || isUnsupportedNetwork
                    ? 'bg-orange-500/20 border-2 border-orange-500 text-orange-300'
                    : 'bg-transparent border border-white/60 text-white hover:bg-white/10',
                )}
              >
                <span className="hidden sm:inline">
                  {isUnsupportedNetwork ? (
                    <span className="text-xs">(Unsupported)</span>
                  ) : (
                    chain?.name || 'Select Chain'
                  )}
                </span>
                <span className="sm:hidden">{isUnsupportedNetwork ? '!' : chain?.name?.slice(0, 3) || 'Chain'}</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown */}
              {showChainSelector && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#1a1a1a] border border-white/20 shadow-lg z-50">
                  {supportedChains.map((supportedChain) => (
                    <button
                      key={supportedChain.id}
                      onClick={() => handleChainSwitch(supportedChain.id)}
                      className={clsx(
                        'w-full text-left px-4 py-3 text-sm lg:text-base transition-colors duration-200',
                        'hover:bg-white/10',
                        (
                          isConnected && walletChain
                            ? walletChain.id === supportedChain.id
                            : chainId === supportedChain.id
                        )
                          ? 'text-white font-medium'
                          : 'text-gray-400',
                        'first:rounded-t-xl last:rounded-b-xl',
                      )}
                    >
                      {supportedChain.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Wallet Connect Button */}
            <button
              onClick={handleWalletConnectClick}
              className={clsx(
                isConnected
                  ? 'bg-transparent border border-white/60 text-white hover:bg-white/10'
                  : 'bg-white text-[#010101] hover:bg-gray-100',
                'text-sm lg:text-base font-medium',
                'rounded-2xl',
                'transition-colors duration-200',
                'focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black',
                'whitespace-nowrap',
                'h-10 lg:h-12',
                isConnected ? 'px-3 lg:px-5' : 'px-4 lg:px-6',
                'flex items-center justify-center gap-2',
              )}
              aria-label={isConnected ? 'Disconnect wallet' : 'Connect wallet'}
            >
              {isConnected && address ? (
                <>
                  <div className="w-5 h-5 lg:w-6 lg:h-6 rounded-full bg-[#D9D9D9]" />
                  <span className="hidden sm:inline">{formatAddress(address)}</span>
                  <span className="sm:hidden">{address.substring(0, 6)}</span>
                </>
              ) : (
                <span className="hidden sm:inline">Wallet Connect</span>
              )}
              {!isConnected && <span className="sm:hidden">Connect</span>}
            </button>
          </div>
        )}

        {/* Mobile Menu Button */}
        {isMobile && (
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="p-2 transition-colors"
            aria-label="Toggle menu"
          >
            {showMobileMenu ? (
              <svg
                className="w-6 h-6 text-white/40 transition-all duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <img src={mobileMenuButtonSvg} alt="Menu" className="w-6 h-6" />
            )}
          </button>
        )}
      </div>

      {/* Mobile Navigation Overlay */}
      {isMobile && showMobileMenu && (
        <div className="fixed inset-0 top-0 left-0 w-full h-full bg-black/60 backdrop-blur-[20px] z-50">
          <div className="flex flex-col h-full">
            {/* Header in overlay */}
            <div className="flex items-center justify-between h-12 px-4 py-2.5">
              <NavLink to={getChainPath('')} onClick={() => setShowMobileMenu(false)}>
                <img src={logoSvg} alt="Logo" className="h-6 w-auto" />
              </NavLink>
              <button
                onClick={() => setShowMobileMenu(false)}
                className="p-2 transition-colors"
                aria-label="Close menu"
              >
                <svg className="w-6 h-6 text-white/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Navigation Items and Wallet */}
            <div className="flex flex-col justify-between flex-1 px-5 pt-8 pb-8">
              <nav className="flex flex-col">
                {navItems
                  .filter((v) => !v.disabled)
                  .map((item) => (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setShowMobileMenu(false)}
                      className={({ isActive }) =>
                        clsx(
                          'py-2.5 text-xl transition-colors duration-200 my-1.5 font-clash',
                          isActive ? 'text-white font-medium' : 'text-white/80 font-normal',
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
              </nav>

              {/* Bottom Section: Chain Selector and Wallet Button */}
              <div className="flex flex-col gap-4">
                {/* Chain Selector */}
                <div className="relative" ref={mobileDropdownRef}>
                  <button
                    onClick={() => setShowChainSelector(!showChainSelector)}
                    className={clsx(
                      'flex items-center justify-center gap-2',
                      'w-full h-12 rounded-xl',
                      'text-lg font-medium font-clash',
                      'transition-colors duration-200',
                      isChainMismatch || isUnsupportedNetwork
                        ? 'bg-orange-500/20 border-2 border-orange-500 text-orange-300'
                        : 'bg-transparent border border-white/60 text-white',
                    )}
                  >
                    <span>{isUnsupportedNetwork ? 'Unsupported Network' : chain?.name || 'Select Chain'}</span>
                    <svg
                      className={clsx('w-4 h-4 transition-transform', showChainSelector && 'rotate-180')}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Dropdown */}
                  {showChainSelector && (
                    <div className="absolute bottom-full mb-2 left-0 right-0 rounded-xl bg-[#1a1a1a] border border-white/20 shadow-lg z-50 max-h-60 overflow-y-auto">
                      {supportedChains.map((supportedChain) => (
                        <button
                          key={supportedChain.id}
                          onClick={() => {
                            handleChainSwitch(supportedChain.id);
                            setShowMobileMenu(false);
                          }}
                          className={clsx(
                            'w-full text-left px-4 py-3 text-base transition-colors duration-200',
                            'hover:bg-white/10',
                            (
                              isConnected && walletChain
                                ? walletChain.id === supportedChain.id
                                : chainId === supportedChain.id
                            )
                              ? 'text-white font-medium'
                              : 'text-gray-400',
                            'first:rounded-t-xl last:rounded-b-xl',
                          )}
                        >
                          {supportedChain.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Wallet Button */}
                <button
                  onClick={() => {
                    handleWalletConnectClick();
                    setShowMobileMenu(false);
                  }}
                  className={clsx(
                    'flex items-center justify-center gap-2.5',
                    'w-full h-12 rounded-xl',
                    'text-lg font-medium font-clash',
                    'transition-colors duration-200',
                    isConnected
                      ? 'bg-transparent border border-white/60 text-white'
                      : 'bg-transparent border border-white/60 text-white',
                  )}
                >
                  {isConnected && address ? (
                    <>
                      <div className="w-6 h-6 rounded-full bg-[#D9D9D9]" />
                      <span>{formatAddress(address)}</span>
                    </>
                  ) : (
                    <span>Connect Wallet</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
