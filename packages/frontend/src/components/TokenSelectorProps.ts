import { TokenMetadataType } from '@/network/types';

export interface TokenSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (token: TokenMetadataType) => void;
  selectedToken: TokenMetadataType | null;
  otherToken: TokenMetadataType | null;
  title?: string;
}
