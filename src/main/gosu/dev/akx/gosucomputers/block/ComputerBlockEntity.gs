package dev.akx.gosucomputers.block

uses dev.akx.gosucomputers.GosuComputersMod
uses dev.akx.gosucomputers.api.ComputerStorage
uses dev.akx.gosucomputers.item.ComputerComponentItem
uses dev.akx.gosucomputers.item.DeviceItems
uses dev.akx.gosucomputers.item.EepromItem
uses dev.akx.gosucomputers.os.GosuOS
uses dev.akx.gosucomputers.os.GosuRuntime
uses dev.akx.gosucomputers.os.GosuComputersConfig
uses net.minecraft.core.BlockPos
uses net.minecraft.core.NonNullList
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.item.ItemStack
uses net.minecraft.world.item.component.CustomData
uses net.minecraft.world.item.component.ItemContainerContents
uses net.minecraft.world.level.block.entity.BlockEntity
uses net.minecraft.world.level.block.entity.BlockEntityType
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.level.storage.ValueInput
uses net.minecraft.world.level.storage.ValueOutput
uses java.util.HashMap

/** A case with one persistent, slot-typed component inventory. */
class ComputerBlockEntity extends BlockEntity {
  static var TYPE: BlockEntityType<ComputerBlockEntity>
  static final var SLOT_COUNT = 7
  static final var EEPROM_SLOT = 6

  private var _components: NonNullList<ItemStack>
  private var _storage: ComputerStorage
  private var runtime = new GosuRuntime()

  construct(pos: BlockPos, state: BlockState) {
    super(TYPE, pos, state)
    _components = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY)
    _storage = new ComputerStorage(\ -> setChanged())
  }

  static function initialize() {
    var id = GosuComputersMod.id("computer")
    TYPE = net.minecraft.core.Registry.register(BuiltInRegistries.BLOCK_ENTITY_TYPE, id,
      new BlockEntityType<ComputerBlockEntity>(\pos, state -> new ComputerBlockEntity(pos, state), java.util.Collections.singleton(DeviceBlocks.computerBlock())))
  }

  function componentCount(): int { return SLOT_COUNT }

  function componentAt(slot: int): ItemStack {
    return slot >= 0 && slot < SLOT_COUNT ? _components.get(slot).copy() : ItemStack.EMPTY
  }

  function hasEeprom(): boolean { return !_components.get(EEPROM_SLOT).isEmpty() }

  function eepromStack(): ItemStack { return componentAt(EEPROM_SLOT) }

  function eepromProgram(): String { return EepromItem.program(_components.get(EEPROM_SLOT)) }

  function eepromProgramSizeBytes(): int {
    return eepromProgram().getBytes(java.nio.charset.StandardCharsets.UTF_8).length
  }

  function eepromProgramFits(): boolean { return eepromProgramSizeBytes() <= 4096 }

  /** Installs into the first compatible free bay, matching the original case's slot classes. */
  function installComponent(stack: ItemStack): int {
    if (stack == null || stack.isEmpty() || !(stack.getItem() typeis ComputerComponentItem)) {
      return -1
    }
    var component = stack.getItem() as ComputerComponentItem
    var slots = slotsFor(component.kind())
    for (slot in slots) {
      if (_components.get(slot).isEmpty()) {
        _components.set(slot, stack.copyWithCount(1))
        _storage.setCapacityBytes(diskCapacityBytes())
        if (component.kind() == "hdd") {
          loadStorageFromDrive()
        }
        syncToClient()
        return slot
      }
    }
    return -1
  }

  function installEeprom(stack: ItemStack): boolean {
    return installComponent(stack) == EEPROM_SLOT
  }

  function removeComponent(slot: int): ItemStack {
    if (slot < 0 || slot >= SLOT_COUNT || _components.get(slot).isEmpty()) {
      return ItemStack.EMPTY
    }
    if (slot == 3) { persistStorageToDrive() }
    var removed = _components.get(slot)
    _components.set(slot, ItemStack.EMPTY)
    _storage.setCapacityBytes(diskCapacityBytes())
    if (slot == 3) { _storage.load(new HashMap<String, String>()) }
    setChanged()
    return removed
  }

  function removeAllComponents(): java.util.List<ItemStack> {
    runtime.stop()
    var removed = new java.util.ArrayList<ItemStack>()
    for (slot in 0..(SLOT_COUNT - 1)) {
      var stack = removeComponent(slot)
      if (!stack.isEmpty()) {
        removed.add(stack)
      }
    }
    setChanged()
    runtime = new GosuRuntime()
    return removed
  }

  function removeEeprom(): ItemStack {
    var removed = removeComponent(EEPROM_SLOT)
    if (!removed.isEmpty()) {
      runtime.stop()
      runtime = new GosuRuntime()
    }
    return removed
  }

  function hasCpu(): boolean { return !componentKindAt(4).isEmpty() }

  function hasMemory(): boolean { return ramCapacityBytes() > 0 }

  function cpuTier(): int { return componentTierAt(4) }

  function cpuPerformanceMultiplier(): int {
    var stack = _components.get(4)
    return stack.isEmpty() ? 0 : (stack.getItem() as ComputerComponentItem).performanceMultiplier()
  }

  function ramCapacityBytes(): long {
    return capacityAt(2) + capacityAt(5)
  }

  function diskCapacityBytes(): long { return capacityAt(3) }

  function gpuTier(): int {
    return Math.max(componentTierAt(0), componentTierAt(1))
  }

  function graphicsWidth(): int { return gpuTier() == 0 ? 0 : gpuAt(gpuTier()).graphicsWidth() }
  function graphicsHeight(): int { return gpuTier() == 0 ? 0 : gpuAt(gpuTier()).graphicsHeight() }
  function graphicsDepth(): int { return gpuTier() == 0 ? 0 : gpuAt(gpuTier()).graphicsDepth() }
  function graphicsBufferBytes(): long {
    return (graphicsWidth() as long) * graphicsHeight() * graphicsDepth() / 8
  }

  function start(): boolean {
    if (!hasEeprom() || !hasCpu() || !hasMemory() || !eepromProgramFits()) {
      return false
    }
    var memoryLimit = Math.min(ramCapacityBytes(), GosuComputersConfig.allocationLimitBytes())
    var quota = Math.min(GosuComputersConfig.cpuQuotaWindowNanos(),
      GosuComputersConfig.cpuQuotaNanos() * cpuPerformanceMultiplier())
    return runtime.start(eepromProgram(), memoryLimit, quota,
      GosuComputersConfig.cpuQuotaWindowNanos(), gpuTier(), _storage, cpuTier(), ramCapacityBytes())
  }

  function runtimeStatus(): String { return runtime.status() }
  function runtimeOutput(): String { return runtime.output() }
  function runtimeFrame(): int[] { return runtime.frame() }
  function runtimeFrameRevision(): long { return runtime.frameRevision() }
  function runtimeGraphicsWidth(): int { return runtime.graphicsWidth() }
  function runtimeGraphicsHeight(): int { return runtime.graphicsHeight() }
  function runtimeGraphicsDepth(): int { return runtime.graphicsDepth() }
  function runtimeGraphicsActive(): boolean { return runtime.graphicsActive() }
  function storage(): ComputerStorage { return _storage }
  function submitConsoleInput(line: String) { runtime.submitInput(line) }
  function submitConsoleKey(action: int, keyCode: int, character: String) {
    runtime.submitKey(action, keyCode, character)
  }

  function togglePower() {
    if (runtime.status() == "OFF" || runtime.status() == "HALTED" || runtime.status() == "ERROR") {
      start()
    } else {
      runtime.stop()
    }
    syncToClient()
  }

  function syncToClient() {
    setChanged()
    if (level != null) {
      level.sendBlockUpdated(getBlockPos(), getBlockState(), getBlockState(), net.minecraft.world.level.block.Block.UPDATE_CLIENTS)
    }
  }

  override protected function saveAdditional(output: ValueOutput) {
    super.saveAdditional(output)
    persistStorageToDrive()
    output.store("components", ItemContainerContents.CODEC, ItemContainerContents.fromItems(_components))
  }

  override protected function loadAdditional(input: ValueInput) {
    super.loadAdditional(input)
    _components = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY)
    var contents = input.read("components", ItemContainerContents.CODEC)
    if (contents.isPresent()) {
      contents.get().copyInto(_components)
    } else {
      // Migrate worlds from the previous single EEPROM field.
      var legacy = input.read("eeprom", ItemStack.CODEC)
      if (legacy.isPresent()) {
        _components.set(EEPROM_SLOT, legacy.get())
      }
    }
    _storage.setCapacityBytes(diskCapacityBytes())
    loadStorageFromDrive()
    runtime = new GosuRuntime()
  }

  private function capacityAt(slot: int): long {
    var stack = _components.get(slot)
    return stack.isEmpty() ? 0L : (stack.getItem() as ComputerComponentItem).capacityBytes()
  }

  private function persistStorageToDrive() {
    var drive = _components.get(3)
    if (drive.isEmpty()) { return }
    var customData = drive.get(net.minecraft.core.component.DataComponents.CUSTOM_DATA)
    var root = customData == null ? new net.minecraft.nbt.CompoundTag() : customData.copyTag()
    var storedFiles = new net.minecraft.nbt.CompoundTag()
    for (entry in _storage.entries().entrySet()) {
      storedFiles.putString(entry.getKey(), entry.getValue())
    }
    root.put("gosucomputers_files", storedFiles)
    drive.set(net.minecraft.core.component.DataComponents.CUSTOM_DATA, CustomData.of(root))
  }

  private function loadStorageFromDrive() {
    var files = new HashMap<String, String>()
    var drive = _components.get(3)
    if (!drive.isEmpty()) {
      var customData = drive.get(net.minecraft.core.component.DataComponents.CUSTOM_DATA)
      if (customData != null && !customData.isEmpty()) {
        var storedFiles = customData.copyTag().getCompoundOrEmpty("gosucomputers_files")
        for (path in storedFiles.keySet()) {
          files.put(path, storedFiles.getStringOr(path, ""))
        }
      }
    }
    _storage.load(files)
  }

  private function componentKindAt(slot: int): String {
    var stack = _components.get(slot)
    return stack.isEmpty() ? "" : (stack.getItem() as ComputerComponentItem).kind()
  }

  private function componentTierAt(slot: int): int {
    var stack = _components.get(slot)
    return stack.isEmpty() ? 0 : (stack.getItem() as ComputerComponentItem).tier()
  }

  private function gpuAt(tier: int): ComputerComponentItem {
    var first = _components.get(0).getItem()
    if (! _components.get(0).isEmpty() && (first as ComputerComponentItem).tier() == tier) {
      return first as ComputerComponentItem
    }
    return _components.get(1).getItem() as ComputerComponentItem
  }

  private function slotsFor(kind: String): int[] {
    if (kind == "gpu") { return new int[] {0, 1} }
    if (kind == "ram") { return new int[] {2, 5} }
    if (kind == "hdd") { return new int[] {3} }
    if (kind == "cpu") { return new int[] {4} }
    if (kind == "eeprom") { return new int[] {EEPROM_SLOT} }
    return new int[0]
  }
}
