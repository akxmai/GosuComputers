package dev.akx.gosucomputers.block

uses net.minecraft.core.BlockPos
uses net.minecraft.core.Direction
uses net.minecraft.network.chat.Component
uses net.minecraft.world.InteractionResult
uses net.minecraft.world.entity.player.Player
uses net.minecraft.world.level.Level
uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.state.BlockBehaviour
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.phys.BlockHitResult

class ComputerBlock extends Block {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  override function useWithoutItem(state: BlockState, level: Level, pos: BlockPos, player: Player, hit: BlockHitResult): InteractionResult {
    if (!level.isClientSide()) {
      var displays = 0
      var keyboards = 0
      for (direction in Direction.values()) {
        var neighbor = level.getBlockState(pos.relative(direction)).getBlock()
        if (neighbor typeis ComputerComponentBlock) {
          if (neighbor.componentType() == "display") {
            displays++
          } else if (neighbor.componentType() == "keyboard") {
            keyboards++
          }
        }
      }
      player.sendSystemMessage(Component.literal("Computer components: ${displays} display(s), ${keyboards} keyboard(s). Runtime is not implemented yet."))
    }
    return InteractionResult.SUCCESS
  }
}
