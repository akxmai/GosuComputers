package dev.akx.gosucomputers.block

uses net.minecraft.core.BlockPos
uses net.minecraft.world.level.Level
uses net.minecraft.world.level.block.BaseEntityBlock
uses net.minecraft.world.level.block.entity.BlockEntity
uses net.minecraft.world.level.block.entity.BlockEntityTicker
uses net.minecraft.world.level.block.entity.BlockEntityType
uses net.minecraft.world.level.block.state.BlockBehaviour
uses net.minecraft.world.level.block.state.BlockState

class DisplayBlock extends BaseEntityBlock {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  override function newBlockEntity(pos: BlockPos, state: BlockState): BlockEntity {
    return new DisplayBlockEntity(pos, state)
  }

  override function getTicker<T extends BlockEntity>(level: Level, state: BlockState,
      type: BlockEntityType<T>): BlockEntityTicker<T> {
    return createTickerHelper(type, DisplayBlockEntity.entityType(), \world, pos, blockState, display -> {
      if (!world.isClientSide()) {
        display.tick()
      }
    })
  }
}
