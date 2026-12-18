import { readFileSync } from "node:fs";
import solc from "solc";

const source = readFileSync(new URL("../contracts/refund.sol", import.meta.url), "utf8");
const input = {
  language: "Solidity",
  sources: { "refund.sol": { content: source } },
  settings: {
    evmVersion: "cancun",
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};
const result = JSON.parse(solc.compile(JSON.stringify(input)));
const problems = (result.errors ?? []).filter(({severity}) => severity === "error");
if (problems.length) throw new Error(problems.map(({formattedMessage}) => formattedMessage).join("\n"));
export const artifact = result.contracts["refund.sol"].LocationRefund;
