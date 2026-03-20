# Moonbase Alpha (Moonbeam Testnet) Porting Plan

> Branch: `hackathon/polkadot`
> Target: Moonbase Alpha — Moonbeam testnet (real Polkadot parachain, EVM-compatible)
> Story: xcDOT, xcvDOT (Bifrost), xcLDOT (Acala) are REAL tokens on Moonbeam mainnet via XCM.
>        On Moonbase Alpha we deploy ERC20 mocks with the same symbols/interface.

## Network Info

| 항목 | 값 |
|------|-----|
| Chain ID | `1287` |
| Currency | DEV (18 decimals) |
| RPC (EVM) | `https://rpc.api.moonbase.moonbeam.network` |
| Block Explorer | `https://moonbase.moonscan.io/` |
| Faucet | `https://faucet.moonbeam.network/` |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` |

## 왜 Moonbeam인가?

- Moonbeam은 진짜 Polkadot 파라체인 (Polkadot relay chain에 연결됨)
- Moonbeam 메인넷에는 **xcDOT**, **xcvDOT** (Bifrost), **xcLDOT** (Acala)가 XCM으로 실제 존재
- 테스트넷(Moonbase Alpha)에서는 동일 ERC20 인터페이스의 Mock 토큰 배포
- 스토리: "Moonbeam의 실제 xcToken 생태계와 동일한 인터페이스로 작동"

## 주의사항

- 표준 solc + Hardhat 사용 (EVM 호환)
- `hardhat-network-helpers` (`loadFixture`, `time.increase`) 사용 가능
- 오라클: MockPriceOracle (push oracle) 사용
- ENV 변수 prefix: `MOONBASE_ALPHA_PK_0` 또는 `MOONBASE_ALPHA_MNEMONIC`

---

## 토큰 구성 (Polkadot/Moonbeam 테마)

| Mock 토큰 | 역할 | Decimals | 실제 Moonbeam 메인넷 토큰 |
|-----------|------|----------|-----------------------------|
| MockxcDOT (xcDOT) | Wrapped DOT via XCM | 18 | xcDOT |
| MockxcBTC (xcBTC) | BTC mock | 8 | - |
| MockxcvDOT (xcvDOT) | Bifrost vDOT via XCM | 18 | xcvDOT |
| MockxcLDOT (xcLDOT) | Acala LDOT via XCM | 18 | xcLDOT |
| mDOT | MagniToken (차입 토큰) | 18 | - |
| mBTC | MagniToken (차입 토큰) | 8 | - |

## Cauldron 구성

| Cauldron | 담보 | 차입 | Oracle |
|----------|------|------|--------|
| SimpleCauldron__xcvDOT | MockxcvDOT | mDOT | MockPriceOracle2 (mDOT/xcvDOT) |
| SimpleCauldron__xcLDOT | MockxcLDOT | mDOT | MockPriceOracle2 (mDOT/xcLDOT) |

---

## 배포 순서

```bash
# .env에 MOONBASE_ALPHA_PK_0=<your_pk> 설정 후

npx hardhat run deploy/moonbase-alpha/000-basic-mocks.ts --network moonbase-alpha
npx hardhat run deploy/moonbase-alpha/100-magni-initial.ts --network moonbase-alpha
npx hardhat run deploy/moonbase-alpha/200-basic-oracles.ts --network moonbase-alpha
npx hardhat run deploy/moonbase-alpha/300-basic-cauldrons.ts --network moonbase-alpha
npx hardhat run deploy/moonbase-alpha/800-basic-faucet.ts --network moonbase-alpha
npx hardhat run deploy/moonbase-alpha/900-set-whitelist.ts --network moonbase-alpha
```

배포 후 `packages/deployment/data/moonbase-alpha/contract.json`이 자동 업데이트됨.
그 다음 프론트엔드 빌드/배포.
