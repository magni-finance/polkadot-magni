# URL Parameters Documentation

## Strategy Detail Page

The strategy detail page (`/strategies/:cauldronAddress`) now supports URL query parameters for direct navigation to specific tabs.

### Tab Parameter

**Parameter:** `tab`  
**Values:** `deposit` | `withdraw` | `leverage` | `borrow` | `repay`  
**Default:** `deposit`

### Examples

- Direct link to deposit tab: `/strategies/0xCAULDRON_ADDRESS?tab=deposit`
- Direct link to withdraw tab: `/strategies/0xCAULDRON_ADDRESS?tab=withdraw`
- Direct link to leverage tab: `/strategies/0xCAULDRON_ADDRESS?tab=leverage`
- Direct link to borrow tab: `/strategies/0xCAULDRON_ADDRESS?tab=borrow`
- Direct link to repay tab: `/strategies/0xCAULDRON_ADDRESS?tab=repay`

### Features

1. **Deep Linking**: Users can bookmark or share direct links to specific tabs
2. **Browser History**: Tab changes update the URL, enabling back/forward navigation
3. **Validation**: Invalid tab values default to 'deposit' tab
4. **Persistence**: The selected tab is preserved when refreshing the page

### Implementation Details

- Query parameters are managed using React Router's `useSearchParams` hook
- Initial tab state is determined from the URL on component mount
- Tab changes automatically update the URL without page reload
- All existing tab functionality remains unchanged