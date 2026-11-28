package dev.akx.gosucomputers.block

uses net.minecraft.core.BlockPos
uses net.minecraft.network.chat.Component
uses net.minecraft.world.InteractionResult
uses net.minecraft.world.entity.player.Player
uses net.minecraft.world.item.ItemStack
uses net.minecraft.world.level.Level
uses net.minecraft.world.level.block.BaseEntityBlock
uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.entity.BlockEntity
uses net.minecraft.world.level.block.state.BlockBehaviour
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.phys.BlockHitResult

class ComputerBlock extends BaseEntityBlock {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  override function newBlockEntity(pos: BlockPos, state: BlockState): BlockEntity {
    return new ComputerBlockEntity(pos, state)
  }

  override function useWithoutItem(state: BlockState, level: Level, pos: BlockPos, player: Player, hit: BlockHitResult): InteractionResult {
    var blockEntity = level.getBlockEntity(pos)
    if (!(blockEntity typeis ComputerBlockEntity)) {
      return InteractionResult.PASS
    }
    var computer = blockEntity as ComputerBlockEntity
    if (level.isClientSide()) {
      return InteractionResult.SUCCESS
    }
    if (player.isShiftKeyDown()) {
      var eeprom = computer.removeEeprom()
      if (!eeprom.isEmpty()) {
        if (!player.getInventory().add(eeprom)) {
          Block.popResource(level, pos, eeprom)
        }
        player.sendSystemMessage(Component.literal("EEPROM ejected."))
      }
      return InteractionResult.SUCCESS
    }
    if (!computer.hasEeprom()) {
      player.sendSystemMessage(Component.literal("Install an EEPROM before starting the computer."))
      return InteractionResult.SUCCESS
    }
    if (computer.runtimeStatus() == "OFF") {
      computer.start()
    }
    player.sendSystemMessage(Component.literal("Computer ${computer.runtimeStatus()}: ${computer.runtimeOutput()}"))
    return InteractionResult.SUCCESS
  }

  override function playerDestroy(level: net.minecraft.server.level.ServerLevel, player: net.minecraft.server.level.ServerPlayer, pos: BlockPos, state: BlockState, blockEntity: BlockEntity, tool: ItemStack) {
    if (blockEntity typeis ComputerBlockEntity) {
      var eeprom = (blockEntity as ComputerBlockEntity).removeEeprom()
      if (!eeprom.isEmpty()) {
        Block.popResource(level, pos, eeprom)
      }
    }
    super.playerDestroy(level, player, pos, state, blockEntity, tool)
  }
}
