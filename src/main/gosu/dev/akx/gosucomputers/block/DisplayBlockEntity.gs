package dev.akx.gosucomputers.block

uses dev.akx.gosucomputers.GosuComputersMod
uses net.minecraft.core.BlockPos
uses net.minecraft.core.Direction
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.level.Level
uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.entity.BlockEntity
uses net.minecraft.world.level.block.entity.BlockEntityType
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.level.storage.ValueInput
uses net.minecraft.world.level.storage.ValueOutput
uses net.minecraft.network.protocol.Packet
uses net.minecraft.network.protocol.game.ClientGamePacketListener
uses net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket

/** Server-synced text framebuffer for a single display block. */
class DisplayBlockEntity extends BlockEntity {
  static var TYPE: BlockEntityType<DisplayBlockEntity>

  private var _output = ""
  private var _tickCounter = 0

  construct(pos: BlockPos, state: BlockState) {
    super(TYPE, pos, state)
  }

  static function initialize() {
    var id = GosuComputersMod.id("display")
    TYPE = net.minecraft.core.Registry.register(BuiltInRegistries.BLOCK_ENTITY_TYPE, id,
      new BlockEntityType<DisplayBlockEntity>(\pos, state -> new DisplayBlockEntity(pos, state),
        java.util.Collections.singleton(DeviceBlocks.displayBlock())))
  }

  static function entityType(): BlockEntityType<DisplayBlockEntity> { return TYPE }

  function output(): String { return _output }

  /** Refreshes from the adjacent computer and syncs only when its text changed. */
  function tick() {
    if (level == null || level.isClientSide()) {
      return
    }
    _tickCounter++
    if (_tickCounter < 5) {
      return
    }
    _tickCounter = 0

    var current = ""
    for (direction in Direction.values()) {
      var blockEntity = level.getBlockEntity(worldPosition.relative(direction))
      if (blockEntity typeis ComputerBlockEntity) {
        current = blockEntity.runtimeOutput()
        break
      }
    }
    if (current != _output) {
      _output = current
      setChanged()
      level.sendBlockUpdated(getBlockPos(), getBlockState(), getBlockState(), Block.UPDATE_CLIENTS)
    }
  }

  override protected function saveAdditional(output: ValueOutput) {
    super.saveAdditional(output)
    output.putString("console", _output)
  }

  override protected function loadAdditional(input: ValueInput) {
    super.loadAdditional(input)
    _output = input.getStringOr("console", "")
  }

  override property get UpdatePacket(): Packet<ClientGamePacketListener> {
    return ClientboundBlockEntityDataPacket.create(this)
  }
}
