import { CauldronMetadataType } from '../../network/types';

export const getRiskColor = (risk: CauldronMetadataType['strategy']['riskLevel']) => {
  switch (risk) {
    case 'Low':
      return 'text-green-400';
    case 'Medium':
      return 'text-yellow-400';
    case 'High':
    case 'Extreme':
      return 'text-red-400';
    default:
      return 'text-white';
  }
};
