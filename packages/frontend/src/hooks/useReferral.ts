import { useEffect, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

/**
 * Custom hook to manage referral parameter persistence across navigation
 * - Stores referral in sessionStorage when first detected
 * - Preserves referral parameter across all navigation
 * - Returns current referral value
 */
export function useReferral(): string | null {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Storage key for referral
  const REFERRAL_KEY = 'mount_referral';

  // Get referral from URL or storage
  const referral = useMemo(() => {
    // First check URL params
    const urlReferral = searchParams.get('referral');

    if (urlReferral) {
      // Store in sessionStorage for persistence
      sessionStorage.setItem(REFERRAL_KEY, urlReferral);
      return urlReferral;
    }

    // If not in URL, check sessionStorage
    return sessionStorage.getItem(REFERRAL_KEY);
  }, [searchParams]);

  // Ensure referral param is in URL if we have it stored
  useEffect(() => {
    const storedReferral = sessionStorage.getItem(REFERRAL_KEY);
    const currentReferral = searchParams.get('referral');

    // If we have a stored referral but it's not in the current URL, add it
    if (storedReferral && !currentReferral) {
      // Create new search params with referral
      const newSearchParams = new URLSearchParams(searchParams);
      newSearchParams.set('referral', storedReferral);

      // Update URL without triggering navigation
      const newUrl = `${location.pathname}?${newSearchParams.toString()}`;
      window.history.replaceState(null, '', newUrl);
    }
  }, [location.pathname, searchParams]);

  return referral;
}

/**
 * Helper function to append referral to a path
 * Used when building navigation links
 */
export function appendReferralToPath(path: string, referral?: string | null): string {
  if (!referral) {
    // Try to get from sessionStorage as fallback
    referral = sessionStorage.getItem('mount_referral');
  }

  if (!referral) {
    return path;
  }

  // Parse the path to handle existing query params
  const [pathname, search] = path.split('?');
  const searchParams = new URLSearchParams(search || '');

  // Add referral param
  searchParams.set('referral', referral);

  return `${pathname}?${searchParams.toString()}`;
}
