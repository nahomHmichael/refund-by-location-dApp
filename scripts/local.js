import { BrowserProvider, ContractFactory } from "ethers";
import { network } from "hardhat";
import { artifact } from "./compiler.js";

export async function setup() {
  const connection = await network.connect("demo");
  try {
    const provider = new BrowserProvider(connection.provider, undefined, { cacheTimeout: -1 });
    const employer = await provider.getSigner(0);
    const employee = await provider.getSigner(1);
    const stranger = await provider.getSigner(2);
    const contract = await new ContractFactory(
      artifact.abi, "0x" + artifact.evm.bytecode.object, employer,
    ).deploy();
    await contract.waitForDeployment();
    return {
      contract,
      employee,
      employeeAddress: await employee.getAddress(),
      strangerAddress: await stranger.getAddress(),
      advance: (seconds) => connection.provider.request({method: "evm_increaseTime", params: [seconds]}),
      close: () => connection.close(),
    };
  } catch (error) {
    await connection.close();
    throw error;
  }
}
