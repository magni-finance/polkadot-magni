import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

interface RedirectWithParamsProps {
  to: string;
  replace?: boolean;
}

/**
 * Custom redirect component that preserves query parameters
 * Use this instead of Navigate when you want to keep search params
 */
export const RedirectWithParams: React.FC<RedirectWithParamsProps> = ({ to, replace = true }) => {
  const location = useLocation();

  // Append current search params to the redirect target
  const targetPath = location.search ? `${to}${location.search}` : to;

  return <Navigate to={targetPath} replace={replace} />;
};
