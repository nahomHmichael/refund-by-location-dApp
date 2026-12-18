import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "../scripts/local.js";

const latitude = 9_000_000;
const longitude = 38_000_000;
const reward = 1_000_000_000_000_000n;

test("records boundary check-ins and pays the agreed reward once", async () => {
  const { contract, employee, employeeAddress, advance, close } = await setup();
  try {
    await (await contract.register(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward})).wait();
    const grant = contract.connect(employee);
    await (await grant.checkIn(latitude + 100, longitude)).wait();
    await assert.rejects(grant.claim.staticCall());
    await advance(60);
    await (await grant.checkIn(latitude, longitude)).wait();
    await advance(60);
    await (await grant.checkIn(latitude, longitude)).wait();
    await assert.rejects(contract.reclaim.staticCall(employeeAddress));
    const provider = contract.runner.provider;
    const before = await provider.getBalance(employeeAddress);
    const receipt = await (await grant.claim()).wait();
    assert.equal(await provider.getBalance(employeeAddress), before + reward - receipt.fee);
    assert.equal((await contract.grants(employeeAddress)).state, 4n);
    assert.equal(await contract.runner.provider.getBalance(await contract.getAddress()), 0n);
    await assert.rejects(grant.claim.staticCall());
    await assert.rejects(grant.checkIn.staticCall(latitude, longitude));
  } finally { await close(); }
});

test("rejects unauthorized registration, unregistered check-in and invalid coordinates", async () => {
  const { contract, employee, employeeAddress, close } = await setup();
  try {
    const grant = contract.connect(employee);
    await assert.rejects(grant.register.staticCall(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward}));
    await assert.rejects(grant.checkIn.staticCall(latitude, longitude));
    await assert.rejects(contract.register.staticCall(employeeAddress, 90_000_001, longitude, 100, 120, 90, 3600, {value: reward}));
    await assert.rejects(contract.register.staticCall(employeeAddress, latitude, longitude, 0, 120, 90, 3600, {value: reward}));
    await assert.rejects(contract.register.staticCall(employeeAddress, latitude, longitude, 100, 120, 90, 3600));
    await (await contract.register(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward})).wait();
    await assert.rejects(grant.checkIn.staticCall(latitude, 180_000_001));
    await assert.rejects(contract.register.staticCall(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward}));
  } finally { await close(); }
});

test("outside check-in is recorded as noncompliant and releases escrow to the employer", async () => {
  const { contract, employee, employeeAddress, close } = await setup();
  try {
    await (await contract.register(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward})).wait();
    const grant = contract.connect(employee);
    await (await grant.checkIn(latitude + 101, longitude)).wait();
    assert.equal((await contract.grants(employeeAddress)).state, 3n);
    await assert.rejects(grant.claim.staticCall());
    await assert.rejects(grant.reclaim.staticCall(employeeAddress));
    await (await contract.reclaim(employeeAddress)).wait();
    assert.equal((await contract.grants(employeeAddress)).state, 5n);
    await assert.rejects(contract.reclaim.staticCall(employeeAddress));
  } finally { await close(); }
});

test("a missed cadence marks a grant noncompliant, and an unused grant expires", async () => {
  const { contract, employee, employeeAddress, strangerAddress, advance, close } = await setup();
  try {
    await (await contract.register(employeeAddress, latitude, longitude, 100, 120, 90, 3600, {value: reward})).wait();
    await (await contract.register(strangerAddress, latitude, longitude, 100, 120, 90, 200, {value: reward})).wait();
    await assert.rejects(contract.reclaim.staticCall(strangerAddress));
    const grant = contract.connect(employee);
    await (await grant.checkIn(latitude, longitude)).wait();
    await advance(91);
    await (await grant.checkIn(latitude, longitude)).wait();
    assert.equal((await contract.grants(employeeAddress)).state, 3n);
    await advance(200);
    await (await contract.reclaim(strangerAddress)).wait();
    assert.equal((await contract.grants(strangerAddress)).state, 5n);
  } finally { await close(); }
});
