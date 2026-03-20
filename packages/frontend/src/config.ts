// A list of chain ids to disable, e.g. ['31337'] to disable localhost testnet
export const DISABLED_NETWORK_IDS = import.meta.env.VITE_DISABLED_NETWORK_IDS?.split(',').filter(Boolean) || [];

// Show "Test Page" in header navigation
export const DISABLE_TEST_PAGE = import.meta.env.VITE_DISABLE_TEST_PAGE?.match(/1|y|yes|Y|true/i) !== null;

// Show "Faucet" in header navigation
export const DISABLE_FAUCET = import.meta.env.VITE_DISABLE_FAUCET?.match(/1|y|yes|Y|true/i) !== null;
