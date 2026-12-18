import { formatEther, parseEther } from "ethers";
import { setup } from "./local.js";

const { contract, employee, employeeAddress, advance, close } = await setup();
try {
  const reward = parseEther("0.001");
  const latitude = 9_000_000;
  const longitude = 38_000_000;
  await (await contract.register(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward})).wait();
  console.log(`Local deployment: ${await contract.getAddress()}, escrow: ${formatEther(reward)} test ETH`);
  const grant = contract.connect(employee);
  for (let index = 0; index < 3; index++) {
    if (index > 0) await advance(60);
    await (await grant.checkIn(latitude + 50, longitude)).wait();
  }
  const receipt = await (await grant.claim()).wait();
  console.log(`Payout confirmed at block ${receipt.blockNumber}; state = Paid`);
} finally {
  await close();
}
