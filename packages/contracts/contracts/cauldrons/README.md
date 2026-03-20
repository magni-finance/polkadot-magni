## Replacement

| Abracadabra (Expression)       | Abracadabra (Meaning)                      | Magni (Expression)      |
| ------------------------------ | ------------------------------------------ | ----------------------- |
| `bentoBox.balanceOf(mim)`      | MIM shares of BentoBox (borrrow/repay)     | `mBTC.balanceOf()`      |
| `bentoBox.balanceOf(col)`      | Collateral shares of BentoBox (collateral) | `userCollateralShare()` |
| `bentoBox.toShare(mim)`        | borrow/repay share, fee earned             | `mBTC.balanceOf()`      |
| `bentoBox.toAmount(mim)`       | reduceSupply                               |                         |
| `bentoBox.toShare(col)`        | NOT USED                                   | `convertToShares()`     |
| `bentoBox.toAmount(col)`       | solvent                                    | `convertToAssets()`     |
| `bentoBox.totals(col)`         | to calc margin                             | `strategyTotals()`      |
| `bentoBox.totals(col).base`    | share                                      |                         |
| `bentoBox.totals(col).elastic` | asset                                      |                         |

## Price

- COL / MIM (`exchangeRate`: MIM to COL)
-

## Diff

```bash
diff Cauldron.sol CauldronV4__REF.sol
```
