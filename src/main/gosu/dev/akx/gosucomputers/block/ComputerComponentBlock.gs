package dev.akx.gosucomputers.block

uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.state.BlockBehaviour

abstract class ComputerComponentBlock extends Block {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  abstract function componentType(): String
}
