import { createConfig, fallback, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { chains, moneyChain } from "./chain";

export const wagmiConfig = createConfig({
  chains: [moneyChain],
  connectors: [injected()],
  transports: { [moneyChain.id]: fallback(chains.money.rpcUrls.map((u) => http(u))) },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
