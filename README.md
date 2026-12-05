# LOCKSTEP

**Hardware-signed phone heartbeats on Avalanche turn pay-as-you-go phone loans into collateral investors can verify, funded by a senior/junior USDC pool.**

---

## 1. At a glance

| | |
|---|---|
| **Event** | DeFi Hackathon · 4Vision × Team1 Türkiye · 2–5 Dec 2026 · Arkhaus İstanbul |
| **Challenge / track** | Lending & Yield, Real-World Assets |
| **Short description** | Pay-as-you-go phone lenders in emerging markets use a remote device lock as their only collateral, but the investors funding them cannot see whether the phones exist or whether the lock rules are applied. LOCKSTEP verifies a daily hardware-signed heartbeat from every financed phone with Avalanche's P-256 precompile, computes the lock level from rules fixed in a contract, and funds the loans from a senior/junior USDC pool whose loss waterfall is onchain. |
| **Repository** | https://github.com/sayweer/lockstep |
| **Demo video** | https://youtu.be/5BFR1tx68As |
| **Live demo** | https://lockstep-omega.vercel.app/ (Vercel: data room, demo console and the phone relayer API `/api/relay/*`; reads Fuji C-Chain and the LOCKSTEP L1 directly) |
| **Pitch deck** | N/A |
| **Network** | Money on Avalanche Fuji C-Chain (43113); device contracts on our own Fuji L1 "LOCKSTEP Device Chain" (chain ID 202612), connected over ICM. See section 3.3 |
| **L1 bonus claimed** | Yes: device enrollment and P-256 heartbeats run on the L1, and payments on C-Chain unlock devices there over Teleporter (section 3.3) |
| **Tech stack** | Solidity 0.8.28, Foundry, OpenZeppelin 5.7 (ERC-4626, P256), Avalanche P-256 precompile, Teleporter/ICM, Next.js, viem, wagmi |
| **Status** | Working end to end across Fuji C-Chain (money) and the LOCKSTEP L1 (devices): tranche deposits, loan origination and repayment on C-Chain; device enrollment, P-256 heartbeats and the lock ladder on the L1; a C-Chain payment unlocks the device on the L1 over ICM. Mobile money and KYC are mocked (section 13) |
| **Team** | Seyit Ali Değirmen, Ali Andaç Erdaş, Barış, see [Team](#14-team) |

## 2. Event partner technologies

**Partner(s) of this event:** Avalanche (main). DT Cloud and Boundless (supporters).

**Did you use the partner's products?** Yes: Avalanche C-Chain, the P-256 precompile (ACP-204), Teleporter/ICM and the Avalanche MCP server. DT Cloud and Boundless were not needed.

**What Avalanche does in this product:**
- **Device heartbeats are verified natively.** Android Keystore only signs with the P-256 curve. Avalanche's precompile at `0x0100` verifies those signatures inside the contract for about 31k gas per call (measured on Fuji), so the phone's secure hardware signs directly into the loan book.
- **Money and device traffic are separated.** Money lives on C-Chain, where USDC and investors are. Device traffic (millions of small writes at scale) runs on our own Avalanche L1, which pays gas in an operator-minted token (STEP) under an operator-controlled fee schedule. Payments on C-Chain unlock devices on the L1 through Teleporter (ICM).

**What you would lose on another EVM chain:**
- The P-256 precompile also exists on some other chains, so that part alone is portable.
- What is Avalanche-specific is the split into a device L1 that pays gas in its own token with a fixed fee model, talks to C-Chain liquidity over native ICM with no third-party bridge, and costs about 1.33 AVAX per validator per month.

| Partner | Product | What it does in your project | How central is it? |
|---|---|---|---|
| Avalanche | C-Chain (Fuji) | Hosts the pool, tranches, loan NFT and the Teleporter notifier | Core |
| Avalanche | P-256 precompile (ACP-204, `0x0100`) | Verifies hardware-signed phone heartbeats onchain | Core |
| Avalanche | Teleporter / ICM | `TeleporterNotifier` and `LockRegistry.receiveTeleporterMessage` carry loan and "paid" messages from C-Chain to the device L1; an ICM relayer delivers them | Core |
| Avalanche | Own L1 (Subnet-EVM precompiles) | Device chain: gas token STEP, NativeMinter, FeeManager, Warp; Teleporter predeployed; P-256 precompile | Core |
| Avalanche | Avalanche MCP server | Docs, CLI and RPC lookups while building | Minor |

**Bonus tasks attempted:** L1 bonus (section 3.3).

## 3. Onchain deployments

All contracts are deployed after kickoff and listed in [`deployments/fuji.json`](deployments/fuji.json) and `hackathon.json`. C-Chain contracts are verified on Routescan/Snowtrace. The L1 has no public block explorer; its contracts and transactions are checked over its RPC (commands in section 3.3).

### 3.1 Contracts

| Network | Contract / purpose | Address | Explorer link | Verified source |
|---|---|---|---|---|
| Avalanche Fuji | LockstepPool: loan book, NAV, loss waterfall, notifications | `0xC7669CF274569D9986dF63cd33428C1d1c7fc70c` | https://testnet.snowtrace.io/address/0xC7669CF274569D9986dF63cd33428C1d1c7fc70c | Yes |
| Avalanche Fuji | SeniorVault: ERC-4626 senior tranche (KYC tier 1) | `0x3857FDA2E61C77223131c3c2018514633868Ac16` | https://testnet.snowtrace.io/address/0x3857FDA2E61C77223131c3c2018514633868Ac16 | Yes |
| Avalanche Fuji | JuniorVault: ERC-4626 first-loss tranche (KYC tier 2) | `0x36e3fc3b0c82d9cE06778e2ADc5B0B88d3a7DE97` | https://testnet.snowtrace.io/address/0x36e3fc3b0c82d9cE06778e2ADc5B0B88d3a7DE97 | Yes |
| Avalanche Fuji | LoanNFT: ERC-721 per loan, restricted transfers | `0x0B96Da38b797730f3b621091cAE479f980633Bc1` | https://testnet.snowtrace.io/address/0x0B96Da38b797730f3b621091cAE479f980633Bc1 | Yes |
| Avalanche Fuji | InvestorRegistry: KYC tiers and expiry | `0xF17Ee8E4BAB9d9c145f802C3554b06965A0f5860` | https://testnet.snowtrace.io/address/0xF17Ee8E4BAB9d9c145f802C3554b06965A0f5860 | Yes |
| Avalanche Fuji | OriginatorRegistry: lenders, distributors, limits, price caps | `0x597a5020F28507eD2975b20Ce0402f576Cc7D94a` | https://testnet.snowtrace.io/address/0x597a5020F28507eD2975b20Ce0402f576Cc7D94a | Yes |
| Avalanche Fuji | LocalNotifier: pool → LockRegistry on the same chain (used before the L1; rollback path) | `0xf434a34b388838405a5cf83a7922246A69a86b65` | https://testnet.snowtrace.io/address/0xf434a34b388838405a5cf83a7922246A69a86b65 | Yes |
| LOCKSTEP L1 (202612) | DeviceRegistry: hardware P-256 keys, no double financing | `0x4aE7Cb69E7492DaFD5bD2Aa891e2db2B3937a8aF` | https://lockstep-omega.vercel.app/l1/address/0x4aE7Cb69E7492DaFD5bD2Aa891e2db2B3937a8aF | No (no explorer on the L1; same source as the verified C-Chain copy below) |
| LOCKSTEP L1 (202612) | HeartbeatHub: P-256-verified heartbeats and lock receipts | `0x808b1013eb6C17aac91424CfC3C9bB6C73439c8D` | https://lockstep-omega.vercel.app/l1/address/0x808b1013eb6C17aac91424CfC3C9bB6C73439c8D | No (as above) |
| LOCKSTEP L1 (202612) | LockRegistry: lock levels, disputes, late unlocks, emergency unlock; Teleporter receiver | `0x4096ac6D3F2395dA29743eD238ACD91880E8b4f7` | https://lockstep-omega.vercel.app/l1/address/0x4096ac6D3F2395dA29743eD238ACD91880E8b4f7 | No (as above) |
| Avalanche Fuji | TeleporterNotifier: pool → LockRegistry on the L1 over ICM (the pool's active notifier) | `0x8343Ca8a51A830d917b22c349e571fe8E4B27132` | https://testnet.snowtrace.io/address/0x8343Ca8a51A830d917b22c349e571fe8E4B27132 | Yes |
| Avalanche Fuji | (Retired) DeviceRegistry: C-Chain fallback copy, replaced by the L1 deployment; hardware P-256 keys, no double financing | `0xA74f0e2fb3f8B52f602D50CD2b1A9f6e0D1a116c` | https://testnet.snowtrace.io/address/0xA74f0e2fb3f8B52f602D50CD2b1A9f6e0D1a116c | Yes |
| Avalanche Fuji | (Retired) HeartbeatHub: C-Chain fallback copy, replaced by the L1 deployment; P-256-verified heartbeats and lock receipts | `0x9762AebF5C91077530903c2D1F56E5F4F531d7Fc` | https://testnet.snowtrace.io/address/0x9762AebF5C91077530903c2D1F56E5F4F531d7Fc | Yes |
| Avalanche Fuji | (Retired) LockRegistry: C-Chain fallback copy, replaced by the L1 deployment; lock levels, disputes, late unlocks, emergency unlock | `0xcb7239bfE3024168F4fD7364Fa144a8e810BdBD5` | https://testnet.snowtrace.io/address/0xcb7239bfE3024168F4fD7364Fa144a8e810BdBD5 | Yes |

`LoanNFT` is created by the `LockstepPool` constructor, so its deploy transaction is the pool's deploy transaction.

The pool uses the organizers' Fuji test USDC `0x4B0a3494DfE605bEDD545c5c16e6282Ad79e562a` (6 decimals), claimable from the hackathon faucet `0x68Eb26CF201262cAd4cdE1749783027CD0b8b539`.

### 3.2 Transactions the demo shows

| What happens | Network | Explorer link |
|---|---|---|
| Investor deposits 200 USDC into the junior (first-loss) tranche | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x1ba7dcfaff50292c7c5585f7326bcaaa7aa97a664da4d6b3a1c62831a3f66b8b |
| Investor deposits 600 USDC into the senior tranche | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x8000657b6bdce39c913bf4b4bda5ea6907db11b9dbe3bc4910cc8d80a5d8167a |
| Device P-256 public key is enrolled (software stand-in key, no attestation) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xe9685c9747e074010ea485df895c26ea6af6b96abc6afb63bcf09c9aeb7d3e98 |
| Loan 1 is originated: 120 USDC phone price paid straight to the distributor, DEMO lock profile | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xc9b298f60da939b7e5ab7b9d53e063d841cdbbf27ef1ebdbcdb0861b88814346 |
| Device heartbeat is verified onchain by the P-256 precompile | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xe78a1925daacfd46fadbe1267a5b15881fb17564c78d2ce7ce8048320d5e881a |
| Borrower pays the amount due; lock level goes from 3 to 0 (`Unlocked`) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xec9f4806f99b57812be36acfeecf448500025d02a46c1a6f086bfd9efddd446d |
| Relayer enrolls a second device key through /api/relay/enroll | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x57ddf2b809f8e1ce405d5e4852d99778336817c1c2f15f436eaf874b455b6286 |
| Originate loan 2 on the KE-PAYGO profile (daily instalments, partial lock after 3 days, full after 7) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x56e340161ed1de54ed9c98f4524322c2773b53107ab475dda3fa24022630e257 |
| Device-signed P-256 heartbeat relayed through /api/relay/heartbeat | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xaf7bdb2b47eb848a19cab079567dbccbab2f01e6a3c9d65ca1b2b687eb8f5421 |
| Mock demo KYC: /api/kyc/demo sets tier 1 (7 days) for a fresh address | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x87cf8a336f464adde243c1198ddf45a2ca52426f1fe3b45ce26515597cee091b |
| Anyone re-sends loan 2's state to the device chain (resync, repairs a lost notification) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xfd273670b8ac483ab211cd37761d76f384fa766fddea8948527f3b7d0df5101e |

The rows above ran while the device contracts were on Fuji C-Chain (before the L1 was live). The same flow then ran with the device contracts on the L1, the pool's notifier switched to `TeleporterNotifier`, and every loan update and payment delivered to the L1 over ICM:

| What happens | Network | Explorer link |
|---|---|---|
| Enroll device P-256 public key (software stand-in, no attestation) | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0x66957be1725f5093583aec569d4c2d966d1d2b901ff7981457ef188c3e727d8e |
| Originate loan 3: 120 USDC phone paid straight to the distributor, DEMO lock profile | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x37c39473cffcc49a1a283ae48c57e984ee5c9c93b4f84576bb7d165b943bf81d |
| Device heartbeat verified onchain by the P-256 precompile | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0x4a730258c918ec8ef2254c330ad5da594c32ab2eda35272abb559b0cf77e1c7f |
| Borrower pays the amount due; lock level 3 -> 0 (Unlocked) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xad1d2b4873af68623f618811dd05b0e03bc4ba89cc8cfe24b06f32526157b5c0 |
| Relayer enrolls a second device key through /api/relay/enroll | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0xda8a366b7a4eb36773e7be097fe41b64d8e574e6846114966abf1d5c99dd9a5c |
| Originate loan 4 on the KE-PAYGO profile (daily instalments, partial lock after 3 days, full after 7) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xfc693715c8e8f209694685d66f4c9766ac913d30e181dce8e11eaef5f17d3772 |
| Device-signed P-256 heartbeat relayed through /api/relay/heartbeat | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0x3a884a5d917dd501ffd0d79bc9f08ee43bf471ffb01770b190f07ab1fd8baf2e |
| Anyone re-sends loan 4's state to the device chain (resync, repairs a lost notification) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x2e3100ba232ea6ba02eb4d62ecdfaa83ddb1f510845e3173b042300f8d36246e |

**Real phone test (5 Dec, at the venue):** the Android app on a Realme C55 ran as Device Owner against the L1. Lock level 3 put the phone in kiosk mode, the Emergency call button opened the dialer with 112, and a C-Chain payment unlocked it.

| What happens | Network | Explorer link |
|---|---|---|
| Real phone (Realme C55, Android 15): P-256 key generated in the phone's TEE, enrolled through /api/relay/enroll | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0x9891f41504f767106ea174cb3d07351426285bc81ff98328321dc9ce8b2a1165 |
| Originate loan 5 for the real phone, DEMO lock profile; ICM delivers it to the L1 | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x6726cdaf92b65cc3170c8217f21aee6449a299ade33d29c0e76ed15cf7972d5c |
| Pay loan 5 while the phone is in full restriction (kiosk); the L1 lock level drops to 0 about 4 s later | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xa1d8f91fbb745b96730615bd88bc482ec75c582d9666cbd37ba9ba739646d89a |
| Originate loan 6 for the same phone (retest after the Realme lock-task fix) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x3614d5012812596a75b47e127b193984163833fe3a5c0d1532101e4c21834883 |
| Pay loan 6 at lock level 3; the phone leaves kiosk mode 4 s after the payment was sent | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xd5757ddf14eb78f9255c89e5829a2a837d474e450c827aa9c34a0d9ed905d50e |
| Same phone after a reset: a new TEE key, enrolled again through /api/relay/enroll (one key per loan) | LOCKSTEP L1 (202612) | https://lockstep-omega.vercel.app/l1/tx/0xbc4ee2999c0e71e9a1b558246b6a54124f0aa2b57823a60a7bf6d223feb59341 |
| Demo video run: originate loan 8 for the phone; the L1 lock level went 0 → 1 → 2 → 3 over the next 90 s and the phone followed (notice, partial, kiosk) | Avalanche Fuji | https://testnet.snowtrace.io/tx/0x1cfd3a99f492b0151bbe00cc795ffabf68ff5031a610d71d733964097985517d |
| Demo video run: pay off loan 8 at level 3; the loan closes on both chains and the phone leaves kiosk mode about 1 s later | Avalanche Fuji | https://testnet.snowtrace.io/tx/0xed1ff702282a324283008d422c6226144f8e98421abae6faae242ae5ad866afe |

In the L1 run, loan 3's lock level on the L1 moved 0 → 1 → 2 → 3, and the C-Chain repayment brought it back to 0 once the ICM relayer delivered the message.

Between the heartbeat and the repayment, `LockRegistry.lockLevel(1)` moved 0 → 1 → 2 → 3 as the DEMO profile's time steps passed (1 day = 30 seconds). The full run log comes from [`frontend/scripts/demo-flow.mjs`](frontend/scripts/demo-flow.mjs).

### 3.3 Own Avalanche L1

The device contracts (`DeviceRegistry`, `HeartbeatHub`, `LockRegistry`) run on our own Fuji L1. The pool on C-Chain reaches them through `TeleporterNotifier` and an ICM relayer we run (C-Chain → L1).

| | |
|---|---|
| **Name / chain ID** | LOCKSTEP Device Chain / 202612 |
| **Subnet ID** | `KxCewgKF949Ma7mGYZzREAXbPJofRcKcA4T5LLWExbfLSgK4L` |
| **Blockchain ID** | `2SLYXP4L4UBS1SNYSHfayzj59ybhp8jqpyqutQ1eTdhSGdW2uv` (hex `0xbd3a0caefd4d787a580b50b749fb52414ac9b67aaf4c073ce88f3c800c7f3d52`) |
| **ConvertSubnetToL1Tx** | `2XE99JbkQePy9GBbqanjPpfDNwZ6EhSMKRYnpBQUCX69KNKvFm` (validator manager address `0xfacade…0000` on the L1) |
| **RPC URL** | https://handprint-wrist-entrench.ngrok-free.dev/ext/bc/2SLYXP4L4UBS1SNYSHfayzj59ybhp8jqpyqutQ1eTdhSGdW2uv/rpc |
| **Explorer** | No public EVM block explorer exists for the L1, so the live demo includes a small viewer that reads the L1 RPC: https://lockstep-omega.vercel.app/l1/tx/&lt;hash&gt;, /address/&lt;address&gt;, /block/&lt;n&gt;. Subnet and chain on the P-Chain: https://subnets-test.avax.network/subnets/KxCewgKF949Ma7mGYZzREAXbPJofRcKcA4T5LLWExbfLSgK4L. The same data can be checked with `cast` (below) |
| **Gas token, validators, precompiles** | STEP (18 decimals), minted by the operator (NativeMinter) under an operator fee schedule (FeeManager); Warp with `requirePrimaryNetworkSigners`, so C-Chain messages are verified against Primary Network signatures; TeleporterMessenger v1 predeployed; P-256 precompile active. One PoA validator: AvalancheGo 1.15.3 (Subnet-EVM) in Docker on a team laptop, P-Chain-only sync. Tx and deployer allowlists are **not** enabled in this demo genesis |
| **Why not C-Chain** | Device heartbeats and lock receipts are frequent, tiny writes from many phones. On our own L1 they pay gas in STEP, which the operator mints, instead of AVAX bought by the lender, under a fee schedule the operator controls, and device telemetry stays off the public C-Chain. In production the L1 would also allowlist who may transact (relayers and lenders). Money stays on C-Chain with USDC and investors; a payment there unlocks the phone on the L1 over native ICM, with no third-party bridge. |

**Check it yourself (any machine with Foundry):**

```bash
L1=https://handprint-wrist-entrench.ngrok-free.dev/ext/bc/2SLYXP4L4UBS1SNYSHfayzj59ybhp8jqpyqutQ1eTdhSGdW2uv/rpc
cast chain-id --rpc-url $L1                       # 202612
cast code 0x4096ac6D3F2395dA29743eD238ACD91880E8b4f7 --rpc-url $L1 | head -c 20   # LockRegistry has code
cast receipt 0x4a730258c918ec8ef2254c330ad5da594c32ab2eda35272abb559b0cf77e1c7f --rpc-url $L1 status   # P-256 heartbeat: 1 (success)
```

**Limits we say out loud:** the RPC is served from a laptop through an ngrok tunnel, so it is up while that laptop is online (we keep it on through judging). The validator manager contract was not initialized: the validator set is the one fixed at conversion, which is enough for one validator. Only the C-Chain → L1 ICM direction is relayed; the product does not need L1 → C-Chain messages.

## 4. Built at the event

- **First commit of the project:** 2026-12-04 02:42 (UTC+3), after kickoff (2026-12-02 19:00 UTC+3). No code from before kickoff; earlier work was research and planning only.
- **Open-source libraries / starter kits:** [OpenZeppelin Contracts v5.7.0](https://github.com/OpenZeppelin/openzeppelin-contracts) (ERC-4626, ERC-721, AccessControl, P256, SafeERC20), [forge-std v1.17.0](https://github.com/foundry-rs/forge-std) (`forge init`), Python `cryptography` for P-256 test vectors, Next.js, viem and wagmi for the frontend.
- **How you used AI:** Claude Code (with the Avalanche MCP server) for research, contract and test implementation, deployment scripts, the frontend and documentation. The team reviewed and directed the design; every deployed address and transaction above was produced and checked on chain.

---

## 5. Problem

Pay-as-you-go phone financing works: M-KOPA has 10 million customers and PayJoy 20 million, and handset cost is the main reason 3.1 billion people in mobile coverage stay offline (GSMA, 2026).

The weak point is funding:
- **Lenders pay a lot for money.** A typical PAYGo lender's blended cost of debt, including FX hedging, is often 18% or more (Persistent Energy, 2023).
- **Only the largest lenders get structured funding.** Mid-sized distributors cannot.
- **Investors cannot see the collateral.** The remote device lock is the only collateral, and investors rely on the lender's monthly report to know whether the phones exist and whether the lock is enforced. Onchain credit pools put loans onchain but not the collateral. In 2023–24, Goldfinch backers learned months later that about $2M had been moved out of one borrower's pool and that another pool would repay only about 42% of principal.

**Scenario.** Amina sells vegetables in Kisumu and wants a smartphone to take orders and get paid by M-Pesa. A shop offers it for a small deposit and a daily instalment. The shop's lender needs funding, and an investor abroad asks: "Do these phones exist, and do people actually pay?" Today the only answer is the lender's own report.

## 6. Solution

LOCKSTEP is a funding and evidence rail beneath a licensed lender. It does not lend itself.

1. **Investors fund the pool.** They deposit USDC into the senior tranche (lower risk, KYC tier 1) or the junior first-loss tranche (KYC tier 2). The lender keeps at least 10% of the pool in the junior tranche.
2. **The phone is enrolled.** A P-256 key is generated in the phone's secure hardware (Android Keystore, StrongBox/TEE). Key attestation is checked off-chain and the key is registered in `DeviceRegistry`. One device can back only one loan.
3. **The loan is originated.** `LockstepPool.originate` checks the lender's limit, the model price cap and the cost caps, then pays the phone price straight to an allowlisted distributor. A loan NFT is minted and the lock profile is fixed for the life of the loan.
4. **The phone checks in every day.** It signs a heartbeat with its hardware key. `HeartbeatHub` rebuilds the digest itself (chain ID, contract, device, loan, sequence number, recent block hash) and verifies the signature with the P-256 precompile.
5. **The contract decides the lock level, not the lender.** `LockRegistry.lockLevel` is computed from time and payments: notice, then partial restriction (apps only), then full restriction. Calls, SMS, the emergency dialer and the payment app always stay available.
6. **Paying unlocks the phone.** `repay` on C-Chain notifies the device chain, `lockLevel` returns 0, and the phone unlocks within seconds. When the loan is paid off it closes permanently.

**What makes it different:**
- **Collateral, not just credit, is verifiable.** Every financed phone proves it is alive with a hardware signature checked onchain, and investors read standard repayment metrics computed from onchain payments.
- **Consumer protection is enforced in code.** The lender cannot lock early, skip a step, or change a loan's profile; a dispute freezes the lock; an emergency role can only unlock. The rules follow the Reserve Bank of India's 2026 device-lock guidelines.

**Business model:**
- 10% of the interest paid to the senior tranche.
- An origination fee of at most 0.5%.
- A verification service at about $1–2 per device per year for phones financed outside the pool.

The rule we design to: our total fee must be smaller than the lender's funding saving. In the example in our design notes, the saving is about 4.8 points on a $6.6M senior pool, and our fee is about 44% of it.

## 7. Demo

| Story (landing) | One loan, scroll-driven |
|---|---|
| ![Story](docs/assets/story-hero.png) | ![Lock ladder in the story](docs/assets/story-lock.png) |
| **Pool (data room)** | **Borrower + phone simulator** |
| ![Pool](docs/assets/overview.png) | ![Borrower](docs/assets/borrower.png) |
| **Devices** | **How it works** |
| ![Devices](docs/assets/devices.png) | ![How it works](docs/assets/how-it-works.png) |

**How to try it (under 2 minutes):**
1. Open the live demo. The **Story** page needs no wallet: scroll through one loan (key in the phone's chip, signed heartbeat, the lock ladder 0 → 3, payment, unlock, investor view). Every step links to the transaction that performed it (Snowtrace for C-Chain, the in-app viewer for the L1), and the hero shows the latest heartbeat the chain accepted.
2. **Pool:** live pool value, senior and junior values, NAV, the junior buffer, "fresh collateral" (devices with a heartbeat in the last 24h) and the stress-test slider. At a 40% default rate the junior tranche absorbs the loss and the senior tranche stays whole.
3. **Devices:** every enrolled device, a 24-hour heartbeat trace per device and each P-256-verified heartbeat, linked to its L1 transaction in the in-app viewer.
4. **Borrower:** enter loan `3` (the L1 demo loan) to see `paidUntil`, the live lock level and the phone simulator. Connect MetaMask or Core on Fuji (test AVAX: https://build.avax.network/console/primary-network/faucet); if the loan is overdue, "Pay" sends test USDC. This stands in for mobile money and is marked as a mock. The lock level drops to 0.
5. **Invest:** "Get test USDC" claims from the hackathon faucet. Depositing needs a KYC tier: "Get demo KYC (tier 1)" makes our server set tier 1 for 7 days on `InvestorRegistry`, which is mocked. Tier 2 (junior) is still set by an admin.

To replay the full onchain flow from a terminal, see `frontend/scripts/demo-flow.mjs` (section 11).

## 8. Architecture

```mermaid
flowchart LR
    Phone([Android phone<br/>Keystore P-256]) -- signed heartbeat --> Relayer[Relayer]
    Relayer --> Hub[HeartbeatHub<br/>P-256 precompile 0x0100]
    Phone -- polls lockLevel + paidUntil --> Locks
    subgraph DeviceChain[Device chain: LOCKSTEP L1, chain ID 202612]
      DevReg[DeviceRegistry]
      Hub
      Locks[LockRegistry]
    end
    subgraph CChain[Avalanche C-Chain: money]
      Pool[LockstepPool] --> NFT[LoanNFT]
      Senior[SeniorVault ERC-4626] --> Pool
      Junior[JuniorVault ERC-4626] --> Pool
      Inv[InvestorRegistry] -.KYC tier.- Senior
      Inv -.KYC tier.- Junior
      Orig[OriginatorRegistry] -.limits, caps.- Pool
    end
    Investor([Investor]) --> Frontend[Next.js data room]
    Frontend --> Senior
    Frontend --> Junior
    Borrower([Borrower / mobile money]) -- repay USDC --> Pool
    Pool -- TeleporterNotifier over ICM --> Locks
    Locks --> DevReg
    Hub --> Locks
```

**Components**

| Component | Responsibility | Tech |
|---|---|---|
| LockstepPool | Loan book, interest-first repayment, `paidUntil`, NAV with delinquency provisioning, loss and recovery waterfall, fees, disputes, notifications | Solidity, OpenZeppelin |
| SeniorVault / JuniorVault | ERC-4626 tranches over USDC, tier-gated transfers, subordination rule, withdrawals limited by pool cash | OpenZeppelin ERC-4626 |
| LoanNFT | One ERC-721 per loan, transferable only to the pool or the recovery address | OpenZeppelin ERC-721 |
| InvestorRegistry / OriginatorRegistry | KYC tiers and expiry; lenders, distributors, limits, model price caps, first-loss minimum | Solidity |
| DeviceRegistry | Enroll, rotate and revoke device keys; one active loan per device | Solidity |
| HeartbeatHub | Verifies heartbeats and lock receipts with OpenZeppelin `P256.verify` (precompile with Solidity fallback) | Solidity |
| LockRegistry | Receives pool messages (Teleporter or local), computes lock levels, disputes, `LateUnlock`, unlock-only emergency role | Solidity |
| Notifiers | `LocalNotifier` (same chain) and `TeleporterNotifier` (ICM to the device L1) | Solidity, Teleporter v1 |
| Frontend | Data room, invest, devices, borrower and phone simulator | Next.js, viem, wagmi |
| Android app | Device Owner kiosk, Keystore key, heartbeat service, fail-open lock policy | Kotlin (`android/`) |
| Relayer | Wraps the phone's P-256-signed heartbeat and enrollment into transactions on the device L1; cannot forge a heartbeat | Next.js route handlers, viem |
| ICM relayer | Carries `TeleporterNotifier` messages from C-Chain to `LockRegistry` on the L1; one instance we run next to the L1 node | `icm-relayer` v1.8.4 in Docker |

**Key flows:**
- **Repay → unlock.** `LockstepPool.repay(loanId, amount)` applies interest first, then principal, advances `paidUntil` by whole instalments, closes the loan when principal reaches zero, then calls the notifier with a `LockstepMessages` payment message carrying a per-loan sequence number.
- **Receiving side.** `LockRegistry` accepts only messages from Teleporter with the right source chain and sender, or from an allowlisted local notifier. It rejects stale sequence numbers, never moves `paidUntil` backwards, and emits `Unlocked`. `lockLevel` then returns 0, and the phone, polling every 1–2 seconds, leaves kiosk mode.

**Design decisions:**
1. **Lock level is computed, never stored**, from time, `paidUntil` and an immutable per-loan profile. No admin action can lock a paid-up device or skip a step.
2. **One wire format for two transports.** The pool talks to the device chain through a notifier adapter, so the same contracts ran on Fuji C-Chain first and now run on our L1 over ICM; switching was one `setNotifier` call.
3. **No price oracle.** Values are USDC-denominated and computed from onchain payments. Delinquency is measured with the money chain's `block.timestamp`, never the phone's clock.

### 8.1 Security and risks

| Risk | Applies? | How it is handled | Test |
|---|---|---|---|
| Reentrancy | Yes | Checks-effects-interactions plus `nonReentrant` on every fund-moving function; state is updated before USDC transfers and notifier calls; `LockRegistry` binds the device after its state writes | `testFuzz_RepayNoReentrancy` |
| Oracle manipulation / stale prices | Partly | No price oracle: USDC is assumed $1, the phone is not priced as collateral, and delinquency uses money-chain `block.timestamp` only. Heartbeats must reference a block hash from the last 200 blocks | `test_RevertWhen_StaleAnchor` |
| Liquidation / insolvency / bad debt | Yes | Losses hit the junior tranche first; recoveries refill senior first; new senior deposits and junior withdrawals stop when the junior buffer is below 20%; withdrawals are limited by pool cash; default only after 90+ days overdue | `test_defaultJuniorAbsorbs`, `test_lossExceedsJunior`, `test_recoverySeniorFirst`, `test_subordinationBlocks`, `test_withdrawLimitedByCash`, `invariant_valuesSumToPool`, `invariant_balanceCoversCash` |
| Access control (admin, upgrade, pause) | Yes | No upgradeability; `AccessControlDefaultAdminRules`; no admin path to take funds; pause stops only new originations, never repay, withdraw or unlock; the emergency role can only unlock; per-loan lock profiles are immutable | `test_PauseKeepsRepayAndUnlock`, `test_EmergencyUnlockerCannotLock`, `test_ProfileImmutableAfterOrigination`, `test_forcedTransfer_onlyEnforcer` |
| Decimals and rounding | Yes | USDC has 6 decimals; vaults use `_decimalsOffset = 6`; `Math.mulDiv` with rounding in the vault's favour; senior plus junior value always equals pool value | `testFuzz_roundTrip`, `invariant_valuesSumToPool` |
| Front-running / MEV | Low | Heartbeats and receipts are bound to chain ID, contract, device, loan and sequence, so a relayed copy changes nothing; origination needs the ORIGINATOR role | `test_RevertWhen_SigFromOtherDomain`, `test_RevertWhen_HeartbeatSeqReused` |
| First-depositor / share inflation (vaults) | Yes | OpenZeppelin virtual shares, decimals offset 6, dead-shares seed at setup, cash tracked by an internal counter instead of `balanceOf` | `test_inflationAttack_unprofitable` |
| Signature malleability / precompile behaviour | Yes | OpenZeppelin `P256.verify` rejects high-s and falls back to Solidity if the precompile returns empty (the precompile returns empty instead of reverting on bad input) | `test_RevertWhen_HighS`, `test_FailWhen_PrecompileReturnsEmpty` |
| Double financing / forged ICM | Yes | `pubKeyHash ⇒ device` and `device ⇒ active loan` checks; Teleporter sender, 32-byte source chain ID and origin are all checked; replayed sequence numbers rejected | `test_RevertWhen_DeviceDoubleFinanced`, `test_RevertWhen_ICMUnauthorised`, `test_ICMReplay_paySeq` |
| Rooted phone / emulator | Yes (off-chain) | Android Keystore prevents key extraction, not misuse on a compromised OS. Enrollment relies on Google key attestation checked off-chain (verified boot, locked bootloader, TEE/StrongBox, app identity). The demo uses a software stand-in key without attestation, declared in section 13 | N/A (off-chain) |
| Impaired pool / tranche fairness | Yes | A tranche marked to zero takes no deposits (no free capture of a later recovery); a zero-amount redeem cannot change the senior claim; protocol fees are not paid while the senior tranche is impaired; a cured default is valued as performing again | `test_juniorDepositsCloseWhileJuniorValueIsZero`, `test_zeroRedeemCannotWipeSeniorClaim`, `test_RevertWhen_CollectFeesWhileSeniorImpaired` |
| Lender exits its first loss | Yes | A lender with loans outstanding cannot transfer or redeem junior shares below the minimum first-loss share of pool value | `test_RevertWhen_LenderTransfersFirstLossAway`, `test_RevertWhen_LenderRedeemsBelowFirstLoss` |
| Lost, late or out-of-order pool → device messages | Yes | Every message carries the loan's full snapshot and the newest sequence wins; anyone can call `resync(loanId)` to re-send the current state; a written-off loan stays repayable, so a lock can always be lifted by paying; a dispute freezes the lock for at least 24 hours | `test_resyncDeliversALostCloseNotification`, `test_newerPaymentMessageCarriesTheDispute`, `test_writtenOffLoanCanStillBePaidAndUnlocks` |
| Clock on an idle L1 / wrong phone clock | Yes | The lock rule is a function of stored loan state and a supplied time (`lockLevelAt`, `deviceViewAt`). Phone and data room pass the money chain's latest block time, so an L1 that produces no blocks, or a phone with a wrong clock, cannot shift the lock | `test_lockLevelAtUsesTheSuppliedClock` |
| Known limits (not fixed) | Yes | (1) The `LockRegistry` admin can re-point the notifier, so the admin (a multisig in production) is trusted not to forge loan state; the emergency role stays unlock-only. (2) In Teleporter mode origination is not atomic with the device bind: funds leave C-Chain before the device chain accepts the device (atomic in local mode). (3) Heartbeats are evidence for investors; they do not feed NAV or the lock, and on a chain that produces blocks only on demand several pre-signed heartbeats could share one anchor block. (4) The relayer is gated by a shared token, not per-device authentication. (5) One ICM relayer instance delivers C-Chain → L1 messages. On 5 Dec its C-Chain websocket dropped silently for about 45 minutes, so a new loan reached the L1 late; we forced delivery through the relayer's `/relay` API and restarted it. A late message cannot lock a paid phone: the phone also reads `paidUntil` on C-Chain and unlocks if either chain says paid. Production needs at least two relayers and monitoring. | n/a |

**Static analysis:** Slither 0.11 on `src/` (excluding libraries, tests and scripts). The reentrancy-ordering finding in `LockRegistry` was fixed. The 5 remaining medium findings are strict-equality checks on loan state (for example `principal == 0` to close a loan), which are intended. Foundry: 109 tests pass, including fuzz and invariant tests.

## 9. Tech stack

| Layer | Technology | Why this choice |
|---|---|---|
| Contracts | Solidity 0.8.28, Foundry, OpenZeppelin 5.7 | Audited building blocks (ERC-4626, ERC-721, AccessControl, P256) and fast fuzz/invariant testing |
| Frontend | Next.js, TypeScript, Tailwind, viem, wagmi | Reads directly from both chains, deploys to Vercel |
| Backend / indexing | Next.js route handlers on Vercel for the phone relayer (`/api/relay/*`); `icm-relayer` for ICM; no indexer (the frontend reads events with `getLogs`) | Fewer moving parts for a live demo |
| Oracles / data | None | USDC-denominated, payment-based metrics; no price feed needed |
| AI / ML | N/A | The product has no AI component |
| Blockchain | Avalanche Fuji C-Chain, P-256 precompile, Teleporter/ICM, own Subnet-EVM L1 | Native hardware-signature verification and a cheap permissioned device chain bridged to C-Chain liquidity |

## 10. AI and agents

N/A: the product has no AI component. AI was used only to build it (section 4).

## 11. Getting started

**Prerequisites:**
- Foundry (forge 1.x).
- Node.js 22+ for the frontend.
- Python 3 with `cryptography` for the P-256 signer.
- A wallet with Fuji test AVAX from https://build.avax.network/console/primary-network/faucet.

```bash
git clone --recursive https://github.com/sayweer/lockstep.git lockstep
cd lockstep
cp .env.example .env            # add your own Fuji-only key
cd contracts && forge build && forge test
# deploy (Fuji): device contracts first, then money contracts pointing at LockRegistry
forge script script/DeployDevice.s.sol:DeployDevice --rpc-url fuji --broadcast --verify
LOCK_REGISTRY=<LockRegistry address> forge script script/DeployMoney.s.sol:DeployMoney --rpc-url fuji --broadcast --verify
# frontend
cd ../frontend && npm install && npm run dev
```

**Environment variables:**

| Variable | Required | What it is for |
|---|---|---|
| `FUJI_RPC_URL` | Yes | Fuji RPC endpoint |
| `PRIVATE_KEY` | Only to deploy | Fuji-only deployer key |
| `DEPLOYER_ADDRESS` | No | Address of the deployer key (convenience) |
| `LOCK_REGISTRY` | Only for `DeployMoney` | LockRegistry address the LocalNotifier targets |
| `USDC` | No | Override the test USDC (default: organizers' Fuji USDC) |
| `TELEPORTER`, `MONEY_CHAIN_BLOCKCHAIN_ID`, `LOCAL_NOTIFIER` | No | Device deploy options for the L1/ICM setup |
| `DEMO_DEVICE_P256_KEY` | Only for `demo-flow.mjs` | Software P-256 key standing in for the phone in the scripted demo |
| `RELAYER_PRIVATE_KEY` | Only for the relayer API | Key that sends the phone's enrollments and heartbeats (holds `ENROLLER_ROLE` on the L1) |
| `RELAY_TOKEN` | Only for the relayer API | Shared token the phone sends with relay requests |
| `RELAYER_RPC_URL` | No | Override the device-chain RPC the relayer sends to |
| `NEXT_PUBLIC_RPC_URL`, `NEXT_PUBLIC_DEVICE_RPC_URL` | No | Override the money-chain and device-chain RPCs the frontend reads |
| `ICM_RELAYER_PRIVATE_KEY` | Only to run the ICM relayer | Funded STEP key the `icm-relayer` uses on the L1 (setup in `docs/l1/`) |

**Tests:** run `cd contracts && forge test`. 109 tests cover every fund-moving path and its failure path:
- deposits, withdrawals and subordination
- originate, repay and waterfall, default, write-off and recovery
- KYC transfer rules and the loan NFT
- notifier messages, P-256 heartbeats with real signatures (`vm.signP256`)
- lock ladder, disputes, ICM authorization and replay
- emergency unlock
- invariants: senior plus junior equals pool value; the balance covers cash

**Scripted end-to-end demo:** `frontend/scripts/demo-flow.mjs` deposits, enrolls a device, originates a loan, sends a signed heartbeat, waits for the lock ladder, repays, then runs a second device through the relayer and records every transaction in `deployments/fuji.json`. It reads chains and addresses from the deployment record, so the same script runs with the device contracts on C-Chain or on the L1 (usage in the file header).

## 12. Project structure

```text
.
├── contracts/
│   ├── src/money/        LockstepPool, Senior/JuniorVault, LoanNFT, registries, notifiers
│   ├── src/device/       DeviceRegistry, HeartbeatHub, LockRegistry
│   ├── src/libraries/    LockstepMessages (pool → device-chain wire format)
│   ├── src/interfaces/   notifier, local receiver, Teleporter v1, pool view
│   ├── test/             money/ and device/ test suites (109 tests)
│   └── script/           deploy scripts, reference P-256 signer (p256/)
├── frontend/             Next.js data room, demo console and relayer API
├── android/              Kotlin Device Owner app
├── deployments/fuji.json addresses, deploy and demo transactions
├── docs/l1/              own L1 setup kit (genesis, relayer, runbook)
├── hackathon.json        facts for the jury and the judge tool
└── CLAUDE.md, AGENTS.md  instructions for AI coding agents
```

## 13. What works, what does not

| Feature | Status | Notes |
|---|---|---|
| Senior/junior ERC-4626 tranches, KYC-gated, subordination | ✅ Working | Live on Fuji |
| Loan origination paid to the distributor, cost caps, one loan per device | ✅ Working | Live on Fuji |
| P-256 heartbeat verified onchain | ✅ Working | Live on the L1 via precompile `0x0100` (earlier on Fuji C-Chain) |
| Lock ladder from immutable per-loan profiles, repay → unlock | ✅ Working | Lock ladder on the L1, repayment on Fuji C-Chain, unlock delivered over ICM (DEMO profile: 1 day = 30 s) |
| Disputes, late-unlock record, unlock-only emergency role | ✅ Working | Tested; deployed (disputes start on the pool on C-Chain, lock effects on the L1) |
| NAV, loss waterfall, default and recovery | ✅ Working | Tested; default needs 90+ real days, so it is not shown live |
| Story page (landing) | ✅ Working | Scroll-driven walkthrough of one loan with each step linked to its Fuji transaction; the hero re-checks the latest heartbeat's signature against the P-256 precompile from the visitor's browser (`eth_call` to `0x0100`, returns `…01`); an interactive lock-rule playground reads the lock profiles from `LockRegistry` |
| Data room, demo console and relayer API | ✅ Working | Live at https://lockstep-omega.vercel.app/; the relayer (`/api/relay/enroll`, `/api/relay/heartbeat`) is tested on Fuji: a signed heartbeat was relayed (tx `0xaf7bdb2b47eb848a19cab079567dbccbab2f01e6a3c9d65ca1b2b687eb8f5421`); a tampered signature, a device without a loan, a missing relay token and a repeat within 10 s were rejected |
| Own L1 + Teleporter (ICM) path | ✅ Working | Device contracts live on the LOCKSTEP L1; C-Chain payments unlock devices there over ICM (section 3.2, L1 run). RPC served from a laptop, see the limits in section 3.3 |
| Android Device Owner app | ✅ Working | Built (`android/`, unit tests, heartbeat bytes match the contract digest). Tested on a Realme C55 (Android 15) as Device Owner: TEE-backed key enrolled on the L1, lock levels 1 → 3 with kiosk at level 3, Emergency call opens the dialer with 112, the phone leaves kiosk mode about 4 s after a C-Chain payment. Realme needed one fix: leaving lock task by clearing the allowlist instead of relying on `stopLockTask()` |
| Phone relayer (`/api/relay/enroll`, `/api/relay/heartbeat`) | ✅ Working | Tested against Fuji: enrollment and a P-256 heartbeat relayed, bad signature rejected; deployed on Vercel at `/api/relay/*` and sends to the L1 |
| Mobile money → USDC | 🧪 Mocked | The borrower pays test USDC directly; production would use Kotani Pay or Fonbnk |
| KYC provider | 🧪 Mocked | A "Get demo KYC" button on /invest asks `/api/kyc/demo`, which sets tier 1 (senior) for 7 days from the relayer key (holds `KYC_ADMIN_ROLE`); tier 2 is set by an admin manually |
| Time scale | 🧪 Mocked | DEMO profile uses 1 day = 30 s; same contract logic as real profiles (KE-PAYGO, IN-RBI) |
| Repossessed device resale value | 🧪 Mocked | Stress-test parameter in the data room |
| Device key attestation | 🧪 Mocked | The demo device is a software P-256 key enrolled without attestation |

**Known limitations:**
- The contracts are not audited.
- The lock receipt proves our app reports the lock; it does not prove the screen is unusable. In production the lock is applied by Google Device Lock Controller or Samsung Knox Guard.
- Attestation proves the device is real, not that the borrower is.
- FX risk stays with the lender.
- The NAV loop is capped at 100 active loans.
- On the Realme test phone the default home app can stay set to the LOCKSTEP app after an unlock, so Home reopens it; one adb command resets it. Not yet fixed in the app.

**Next steps (3 months):**
1. A testnet pilot with anonymised data from one mid-sized Kenyan PAYGo distributor.
2. A Device Lock Controller or Knox Guard integration partner.
3. An audit through the Avalanche audit programme.
4. An ERC-7540 withdrawal queue.
5. A Team1 Mini Grant, then the Accelerator.

## 14. Team

| Name | Role in this project | GitHub | Contact (X / LinkedIn) |
|---|---|---|---|
| Seyit Ali Değirmen | Lead: contracts, Avalanche L1 and ICM, deployment | [sayweer](https://github.com/sayweer) | N/A |
| Ali Andaç Erdaş | Contracts, Android app, data room, README, demo video | [aliandacerdass](https://github.com/aliandacerdass) | N/A |
| Barış | Phone setup, pitch and Q&A | [barisyzici](https://github.com/barisyzici) | N/A |

**After the hackathon:** yes. We plan to run a testnet pilot with a Kenyan PAYGo distributor and apply for Team1 grants.

## 15. Anything else

**Answers to the questions judges usually ask:**
- **What is real, what is mocked?** Real: pool, tranches and loan NFT on Fuji C-Chain; device registry, P-256 heartbeat verification and the lock ladder on our own L1; repay on C-Chain unlocking the phone over ICM; a real Android phone (Realme C55) enrolled with a TEE key and locked and unlocked by the chain. Mocked: mobile money, KYC provider, demo time scale, resale value and device attestation (section 13).
- **Why a blockchain instead of a database?** The database belongs to the lender. Here the collateral's liveness is proven by hardware signatures, and the lock rules and loss order are code that the lender cannot change, so an investor anywhere can check them without trusting the lender.
- **Is locking a phone ethical or legal?** Regulators allow it with limits. The Reserve Bank of India's 2026 guidelines allow locking financed phones from 2027 with strict safeguards, and Kenya licenses asset financing. We encode those safeguards:
  - only the financed device
  - gradual restriction
  - calls, SMS, the emergency dialer and the payment app always available
  - unlock within an hour, with late unlocks recorded
  - no personal data
  - dispute freezes the lock
  - closed is final
- **Fail-open.** The phone unlocks if either the pool or the device chain says the loan is paid, and a 72-hour lease lifts the lock if the phone cannot reach the chain.
- **Who takes the first loss?** The junior tranche, where the lender keeps at least 10% of the pool. At a 40% default rate in our stress example the senior tranche is untouched.
- **Isn't this PayJoy plus a blockchain?** PayJoy-style lenders lock phones from a server you must trust, and onchain credit pools put the loan onchain but not the collateral. LOCKSTEP makes the collateral itself verifiable. Large lenders are potential customers, not rivals.
- **Why your own L1?** Heartbeats are frequent, tiny writes from many phones. On the L1 they pay gas in STEP, which the operator mints, under a fee schedule the operator controls, and device telemetry stays off the public C-Chain. Money stays on C-Chain with USDC and investors; Teleporter carries each payment to the L1 with no third-party bridge.
- **Why not lend yourselves?** The money already flows that way: the pool pays the phone price to the shop up front and the borrower repays it with interest in instalments, which goes to investors. Being the lender would need a consumer-credit licence and would put all credit risk on us; a licensed lender originates and keeps the first 10% of losses, and we are the funding and evidence layer under it.
- **What if your laptop or relayer goes down?** The L1 and the ICM relayer run on a team laptop for this demo (section 3.3). If a message is late, a paid phone still unlocks because it also reads `paidUntil` on C-Chain, and a 72-hour lease lifts any lock without chain contact. Production runs several validators and relayers.
- **Why Turkey is not the first market:** consumer phone credit there is capped at 12 months, and paying with crypto is prohibited. Kenya licenses PAYGo asset financing and has M-Pesa-to-USDC ramps on Avalanche.

## 16. License

MIT, see [LICENSE](LICENSE).

---

<sub>Built at the DeFi Hackathon by 4Vision × Team1 Türkiye. Started from the DeFi Hackathon template, based on the <a href="https://github.com/Team1-Turkiye/hackathon-template">Team1 Türkiye hackathon template</a>.</sub>
