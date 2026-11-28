package dev.akx.gosucomputers.item

uses dev.akx.gosucomputers.GosuComputersMod
uses net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.item.CreativeModeTabs
uses net.minecraft.world.item.Item

class DeviceItems {
  private static final var EEPROM: Item = registerEeprom()

  static function eeprom(): Item { return EEPROM }

  static function initialize() {
    CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.REDSTONE_BLOCKS).register(\output -> output.accept(eeprom()))
  }

  private static function registerEeprom(): Item {
    var id = GosuComputersMod.id("eeprom")
    return net.minecraft.core.Registry.register(BuiltInRegistries.ITEM, id,
      new EepromItem(new Item.Properties().stacksTo(1).setId(ResourceKey.create(Registries.ITEM, id))))
  }
}
