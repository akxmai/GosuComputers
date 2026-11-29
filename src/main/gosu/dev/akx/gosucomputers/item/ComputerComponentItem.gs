package dev.akx.gosucomputers.item

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.os.GosuComputersConfig
uses net.minecraft.network.chat.Component
uses net.minecraft.world.InteractionResult
uses net.minecraft.world.item.Item
uses net.minecraft.world.item.context.UseOnContext

/** A tiered component installed in one of the computer's fixed hardware bays. */
class ComputerComponentItem extends Item {
  private var _kind: String
  private var _tier: int

  construct(properties: Item.Properties, kind: String, tier: int) {
    super(properties)
    _kind = kind
    _tier = tier
  }

  function kind(): String { return _kind }
  function tier(): int { return _tier }

  function performanceMultiplier(): int {
    if (_kind != "cpu") { return 1 }
    return _tier == 1 ? 1 : _tier == 2 ? 2 : 4
  }

  function capacityBytes(): long {
    if (_kind == "ram") {
      return _tier == 1 ? 8L * 1024 * 1024 : _tier == 2 ? 16L * 1024 * 1024 : 32L * 1024 * 1024
    }
    if (_kind == "hdd") {
      return GosuComputersConfig.hardDriveCapacityBytes(_tier)
    }
    if (_kind == "eeprom") { return 4096L }
    return 0L
  }

  function graphicsWidth(): int {
    return _tier == 1 ? 32 : _tier == 2 ? 64 : 128
  }

  function graphicsHeight(): int {
    return _tier == 1 ? 18 : _tier == 2 ? 36 : 72
  }

  function graphicsDepth(): int {
    return _tier == 1 ? 1 : _tier == 2 ? 4 : 8
  }

  override function useOn(context: UseOnContext): InteractionResult {
    var level = context.getLevel()
    var blockEntity = level.getBlockEntity(context.getClickedPos())
    if (!(blockEntity typeis ComputerBlockEntity)) {
      return InteractionResult.PASS
    }
    if (level.isClientSide()) {
      return InteractionResult.SUCCESS
    }

    var computer = blockEntity as ComputerBlockEntity
    var slot = computer.installComponent(context.getItemInHand())
    var player = context.getPlayer()
    if (slot < 0) {
      if (player != null) {
        player.sendSystemMessage(Component.literal("No compatible empty component slot."))
      }
      return InteractionResult.FAIL
    }
    if (player != null) {
      if (!player.isCreative()) {
        context.getItemInHand().shrink(1)
      }
      player.sendSystemMessage(Component.literal("Installed ${_kind} tier ${_tier} in slot ${slot + 1}."))
    }
    return InteractionResult.SUCCESS
  }
}
