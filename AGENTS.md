# Working on refund-by-location-dApp

Use ephemeral Hardhat and test ETH. Verify radius, check-in cadence, reclaim and repeated claims. Self-reported GPS cannot establish physical presence.

## Local checks

After the README setup, run from the repository root.

```sh
npm.cmd test
npm.cmd run demo
```

The [verification workflow](.github/workflows/contract.yml) retains `demo.txt` for seven days after a successful run. Report skipped integration checks separately.
