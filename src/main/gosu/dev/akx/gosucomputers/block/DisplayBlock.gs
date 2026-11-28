package dev.akx.gosucomputers.block

uses net.minecraft.world.level.block.state.BlockBehaviour

class DisplayBlock extends ComputerComponentBlock {
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
  }

  override function componentType(): String { return "display" }
}
