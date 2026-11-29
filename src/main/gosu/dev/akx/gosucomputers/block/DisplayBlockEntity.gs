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
  private var _frame = new int[0]
  private var _frameWidth = 0
  private var _frameHeight = 0
  private var _frameDepth = 0
  private var _graphicsActive = false
  private var _frameRevision: long = -1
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
  function frame(): int[] { return java.util.Arrays.copyOf(_frame, _frame.length) }
  function frameWidth(): int { return _frameWidth }
  function frameHeight(): int { return _frameHeight }
  function frameDepth(): int { return _frameDepth }
  function graphicsActive(): boolean { return _graphicsActive }

  /** Refreshes from the adjacent computer and syncs only when its text changed. */
  function tick() {
    if (level == null || level.isClientSide()) {
      return
    }
    _tickCounter++
    var pollConsole = _tickCounter >= 5
    if (pollConsole) { _tickCounter = 0 }

    var current = ""
    var connectedComputer: ComputerBlockEntity = null
    for (direction in Direction.values()) {
      var blockEntity = level.getBlockEntity(worldPosition.relative(direction))
      if (blockEntity typeis ComputerBlockEntity) {
        connectedComputer = blockEntity
        break
      }
    }
    if (connectedComputer != null && pollConsole) {
      current = connectedComputer.runtimeOutput()
    }

    var frameChanged = false
    if (connectedComputer != null && connectedComputer.runtimeFrameRevision() != _frameRevision) {
      _frameRevision = connectedComputer.runtimeFrameRevision()
      _frame = connectedComputer.runtimeFrame()
      _frameWidth = connectedComputer.runtimeGraphicsWidth()
      _frameHeight = connectedComputer.runtimeGraphicsHeight()
      _frameDepth = connectedComputer.runtimeGraphicsDepth()
      _graphicsActive = connectedComputer.runtimeGraphicsActive()
      frameChanged = true
    } else if (connectedComputer == null && (_graphicsActive || _frame.length > 0)) {
      _frame = new int[0]
      _frameWidth = 0
      _frameHeight = 0
      _frameDepth = 0
      _graphicsActive = false
      _frameRevision = -1
      frameChanged = true
    }

    if (current != _output || frameChanged) {
      _output = current
      setChanged()
      level.sendBlockUpdated(getBlockPos(), getBlockState(), getBlockState(), Block.UPDATE_CLIENTS)
    }
  }

  override protected function saveAdditional(output: ValueOutput) {
    super.saveAdditional(output)
    output.putString("console", _output)
    output.putIntArray("frame", _frame)
    output.putInt("frameWidth", _frameWidth)
    output.putInt("frameHeight", _frameHeight)
    output.putInt("frameDepth", _frameDepth)
    output.putBoolean("graphicsActive", _graphicsActive)
  }

  override protected function loadAdditional(input: ValueInput) {
    super.loadAdditional(input)
    _output = input.getStringOr("console", "")
    _frame = input.getIntArray("frame").orElse(new int[0])
    _frameWidth = input.getIntOr("frameWidth", 0)
    _frameHeight = input.getIntOr("frameHeight", 0)
    _frameDepth = input.getIntOr("frameDepth", 0)
    _graphicsActive = input.getBooleanOr("graphicsActive", false)
  }

  override property get UpdatePacket(): Packet<ClientGamePacketListener> {
    return ClientboundBlockEntityDataPacket.create(this)
  }
}
