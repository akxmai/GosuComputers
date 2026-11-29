package dev.akx.gosucomputers.block

uses dev.akx.gosucomputers.GosuComputersMod
uses dev.akx.gosucomputers.item.DeviceItems
uses dev.akx.gosucomputers.os.GosuOS
uses dev.akx.gosucomputers.os.GosuRuntime
uses dev.akx.gosucomputers.os.GosuComputersConfig
uses net.minecraft.core.BlockPos
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.item.ItemStack
uses net.minecraft.world.level.block.entity.BlockEntity
uses net.minecraft.world.level.block.entity.BlockEntityType
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.level.storage.ValueInput
uses net.minecraft.world.level.storage.ValueOutput

class ComputerBlockEntity extends BlockEntity {
  static var TYPE: BlockEntityType<ComputerBlockEntity>

  private var eeprom: ItemStack = ItemStack.EMPTY
  private var runtime = new GosuRuntime()

  construct(pos: BlockPos, state: BlockState) {
    super(TYPE, pos, state)
  }

  static function initialize() {
    var id = GosuComputersMod.id("computer")
    TYPE = net.minecraft.core.Registry.register(BuiltInRegistries.BLOCK_ENTITY_TYPE, id,
      new BlockEntityType<ComputerBlockEntity>(\pos, state -> new ComputerBlockEntity(pos, state), java.util.Collections.singleton(DeviceBlocks.computerBlock())))
  }

  function hasEeprom(): boolean { return !eeprom.isEmpty() }

  function eepromStack(): ItemStack { return eeprom.copy() }

  function installEeprom(stack: ItemStack): boolean {
    if (stack.isEmpty() || hasEeprom() || !stack.is(DeviceItems.eeprom())) {
      return false
    }
    eeprom = stack.copyWithCount(1)
    setChanged()
    return true
  }

  function removeEeprom(): ItemStack {
    if (eeprom.isEmpty()) {
      return ItemStack.EMPTY
    }
    var removed = eeprom
    eeprom = ItemStack.EMPTY
    runtime = new GosuRuntime()
    setChanged()
    return removed
  }

  function start(): boolean {
    if (!hasEeprom()) {
      return false
    }
    return runtime.start(GosuOS.initialEepromProgram(),
      GosuComputersConfig.allocationLimitBytes(),
      GosuComputersConfig.cpuQuotaNanos(),
      GosuComputersConfig.cpuQuotaWindowNanos())
  }

  function runtimeStatus(): String { return runtime.status() }

  function runtimeOutput(): String { return runtime.output() }

  function submitConsoleInput(line: String) { runtime.submitInput(line) }

  function submitConsoleKey(action: int, keyCode: int, character: String) {
    runtime.submitKey(action, keyCode, character)
  }

  override protected function saveAdditional(output: ValueOutput) {
    super.saveAdditional(output)
    if (!eeprom.isEmpty()) {
      output.store("eeprom", ItemStack.CODEC, eeprom)
    }
  }

  override protected function loadAdditional(input: ValueInput) {
    super.loadAdditional(input)
    eeprom = input.read("eeprom", ItemStack.CODEC).orElse(ItemStack.EMPTY)
    runtime = new GosuRuntime()
  }
}
