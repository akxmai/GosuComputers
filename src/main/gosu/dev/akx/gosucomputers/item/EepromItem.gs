package dev.akx.gosucomputers.item

uses dev.akx.gosucomputers.os.GosuOS
uses net.minecraft.core.component.DataComponents
uses net.minecraft.world.item.Item

class EepromItem extends ComputerComponentItem {
  construct(properties: Item.Properties) {
    super(properties, "eeprom", 1)
  }

  static function program(stack: net.minecraft.world.item.ItemStack): String {
    if (stack == null || stack.isEmpty()) {
      return GosuOS.initialEepromProgram()
    }
    var data = stack.get(DataComponents.CUSTOM_DATA)
    if (data == null || data.isEmpty()) {
      return GosuOS.initialEepromProgram()
    }
    return data.copyTag().getStringOr("program", GosuOS.initialEepromProgram())
  }
}
