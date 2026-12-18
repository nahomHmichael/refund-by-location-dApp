# Location-based escrow

An employer deposits a reward for an employee who reports a sequence of in-bounds locations over an agreed period. This Solidity prototype runs on a temporary Hardhat network with simulated ETH.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run compile
npm test
npm run demo
```

The scripts compile [LocationRefund](contracts/refund.sol) in memory with the pinned solc package. The demo deploys with ethers, deposits 0.001 test ETH, submits three check-ins about a minute apart using simulated time, and claims the reward. Expect a deployment address and a payout confirmation. The network disappears when the script exits. No wallet or RPC configuration is needed.

## Grant rules

1. Only the deployer can call `register`. The attached ETH funds one grant per employee address for the lifetime of this contract. The check-in window starts at registration.
2. The employee calls `checkIn` with signed latitude and longitude in millionths of a degree. The first valid report starts the duration clock. The contract compares the squared coordinate distance to the squared radius, including the boundary.
3. Each subsequent report must arrive within the maximum gap. All times use block timestamps in seconds. A report reaching the required duration by the deadline makes the grant eligible. Only that employee can `claim`, once.
4. A report outside the circle, after the deadline or following an excessive gap permanently fails the grant. Malformed coordinates revert without recording a report. The employer can `reclaim` a failed grant or an active grant after its deadline. Eligible rewards remain claimable.

[Tests](test/refund.test.js) cover access, funding, geographic boundaries, missed reports, expiry, recipient balances and repeat withdrawals.

## Trust and privacy

The contract authenticates the sending account. Anyone controlling it can invent coordinates or omit a trip outside the boundary. Reports cannot establish continuous physical presence. The circle uses angular units, so its physical dimensions vary with latitude. Transaction inputs expose location history to network observers.

Use synthetic coordinates and test funds only. This unaudited demo has no device attestation or independent location oracle. The React Native UI, screenshots, Truffle configuration, migrations and exercises are historical material outside the tested workflow. The UI is not connected to this contract.

## Author

Nahom Habtemichael
