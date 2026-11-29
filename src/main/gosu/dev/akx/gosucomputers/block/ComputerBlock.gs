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
uses net.minecraft.server.level.ServerPlayer

class ComputerBlock extends BaseEntityBlock {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  override function newBlockEntity(pos: BlockPos, state: BlockState): BlockEntity {
    return new ComputerBlockEntity(pos, state)
  }

  override function useWithoutItem(state: BlockState, level: Level, pos: BlockPos, player: Player, hit: BlockHitResult): InteractionResult {
    if (!level.isClientSide() && player typeis ServerPlayer) {
      var blockEntity = level.getBlockEntity(pos)
      if (blockEntity typeis ComputerBlockEntity) {
        player.openMenu(blockEntity)
      }
    }
    return InteractionResult.SUCCESS
  }

  override function playerDestroy(level: net.minecraft.server.level.ServerLevel, player: net.minecraft.server.level.ServerPlayer, pos: BlockPos, state: BlockState, blockEntity: BlockEntity, tool: ItemStack) {
    if (blockEntity typeis ComputerBlockEntity) {
      var components = blockEntity.removeAllComponents()
      for (component in components) {
        Block.popResource(level, pos, component)
      }
    }
    super.playerDestroy(level, player, pos, state, blockEntity, tool)
  }
}
