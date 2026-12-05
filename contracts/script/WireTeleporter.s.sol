// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {LockstepPool} from "../src/money/LockstepPool.sol";
import {TeleporterNotifier} from "../src/money/TeleporterNotifier.sol";

/// @notice Points the deployed money chain at a LockRegistry on the device L1 (run on C-Chain).
/// Deploys a TeleporterNotifier for the existing pool and makes it the pool's notifier.
/// Env: PRIVATE_KEY (pool admin), POOL, DEVICE_CHAIN_BLOCKCHAIN_ID (bytes32 of the L1),
///      LOCK_REGISTRY (on the L1), TELEPORTER (default v1), ICM_GAS_LIMIT (default 300k).
/// Afterwards, on the L1: `LockRegistry.setRemote(<C-Chain blockchain ID>, <notifier>)`.
/// Rollback: `pool.setNotifier(<LocalNotifier>)`.
contract WireTeleporter is Script {
    address internal constant DEFAULT_TELEPORTER = 0x253b2784c75e510dD0fF1da844684a1aC0aa5fcf;

    function run() external returns (TeleporterNotifier notifier) {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        LockstepPool pool = LockstepPool(vm.envAddress("POOL"));
        bytes32 deviceChain = vm.envBytes32("DEVICE_CHAIN_BLOCKCHAIN_ID");
        address lockRegistry = vm.envAddress("LOCK_REGISTRY");
        address teleporter = vm.envOr("TELEPORTER", DEFAULT_TELEPORTER);
        uint256 gasLimit = vm.envOr("ICM_GAS_LIMIT", uint256(300_000));

        vm.startBroadcast(pk);
        notifier = new TeleporterNotifier(vm.addr(pk), teleporter, address(pool), deviceChain, lockRegistry, gasLimit);
        pool.setNotifier(address(notifier));
        vm.stopBroadcast();

        console.log("TeleporterNotifier:", address(notifier));
    }
}
