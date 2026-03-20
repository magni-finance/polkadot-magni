import { useChainId } from '@/hooks/useChainId';

import { Navigate } from 'react-router-dom';

// Root page - redirects to deposit page
export default function HomePage() {
  const { getChainPath } = useChainId();
  return <Navigate to={getChainPath('deposit')} replace />;
}
