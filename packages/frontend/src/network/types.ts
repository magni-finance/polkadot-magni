export type TokenMetadataType = {
  address: `0x${string}`;
  decimals: number;
  symbol: string;
  mocked?: true;
  displayPrecision: number;
  minPrecision: number;
  maxPrecision: number;
  logoUrl: string;
};

export type CauldronMetadataType = {
  cauldronAddress: `0x${string}`;
  collateralTokens: TokenMetadataType[];
  debtTokens: TokenMetadataType[];

  strategy: {
    type: 'ERC4626' | 'SmartChef' | 'Simple';
    protocol: 'Magni Finance' | 'Other' | string; // The name of protocol running the strategy
    name: string;
    riskLevel: 'Low' | 'Medium' | 'High' | 'Extreme' | 'Experimental';
    description: string;

    // TODO: add data source for strategy's TVL, APR
  };

  cauldron: {
    name: string;
    description: string;
  };
};
