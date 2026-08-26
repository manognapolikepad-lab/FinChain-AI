import { defineConfig } from "hardhat/config";
import "dotenv/config";
import hardhatEthers from "@nomicfoundation/hardhat-ethers";

export default defineConfig({
    plugins: [hardhatEthers],

    solidity: "0.8.24",

    networks: {
        amoy: {
            type: "http",
            url: process.env.POLYGON_AMOY_RPC_URL!,
            accounts: [process.env.PRIVATE_KEY!],
            chainId: 80002,
            gas: 3000000,
        },
    },
});