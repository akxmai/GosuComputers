package dev.akx.gosucomputers.item

uses dev.akx.gosucomputers.GosuComputersMod
uses net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.item.CreativeModeTabs
uses net.minecraft.world.item.Item

/** Registration for the computer's EEPROM and tiered internal components. */
class DeviceItems {
  private static final var EEPROM: Item = registerEeprom()
  private static final var CPU_1: Item = registerComponent("cpu_t1", "cpu", 1)
  private static final var CPU_2: Item = registerComponent("cpu_t2", "cpu", 2)
  private static final var CPU_3: Item = registerComponent("cpu_t3", "cpu", 3)
  private static final var RAM_1: Item = registerComponent("memory_t1", "ram", 1)
  private static final var RAM_2: Item = registerComponent("memory_t2", "ram", 2)
  private static final var RAM_3: Item = registerComponent("memory_t3", "ram", 3)
  private static final var HDD_1: Item = registerComponent("hard_drive_t1", "hdd", 1)
  private static final var HDD_2: Item = registerComponent("hard_drive_t2", "hdd", 2)
  private static final var HDD_3: Item = registerComponent("hard_drive_t3", "hdd", 3)
  private static final var GPU_1: Item = registerComponent("gpu_t1", "gpu", 1)
  private static final var GPU_2: Item = registerComponent("gpu_t2", "gpu", 2)
  private static final var GPU_3: Item = registerComponent("gpu_t3", "gpu", 3)

  static function eeprom(): Item { return EEPROM }

  static function initialize() {
    CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.REDSTONE_BLOCKS).register(\output -> {
      for (item in componentItems()) {
        output.accept(item)
      }
    })
  }

  private static function componentItems(): java.util.List<Item> {
    return java.util.Arrays.asList(new Item[] {EEPROM, CPU_1, CPU_2, CPU_3, RAM_1, RAM_2, RAM_3,
        HDD_1, HDD_2, HDD_3, GPU_1, GPU_2, GPU_3})
  }

  private static function registerEeprom(): Item {
    var id = GosuComputersMod.id("eeprom")
    return net.minecraft.core.Registry.register(BuiltInRegistries.ITEM, id,
      new EepromItem(new Item.Properties().stacksTo(1).setId(ResourceKey.create(Registries.ITEM, id))))
  }

  private static function registerComponent(path: String, kind: String, tier: int): Item {
    var id = GosuComputersMod.id(path)
    return net.minecraft.core.Registry.register(BuiltInRegistries.ITEM, id,
      new ComputerComponentItem(new Item.Properties().stacksTo(1).setId(ResourceKey.create(Registries.ITEM, id)), kind, tier))
  }
}
