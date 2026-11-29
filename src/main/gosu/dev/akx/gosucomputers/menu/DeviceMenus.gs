package dev.akx.gosucomputers.menu

uses dev.akx.gosucomputers.GosuComputersMod
uses net.fabricmc.fabric.api.menu.v1.ExtendedMenuType
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.world.inventory.MenuType

class DeviceMenus {
  static var COMPUTER: ExtendedMenuType<ComputerMenu, net.minecraft.core.BlockPos>

  static function initialize() {
    COMPUTER = net.minecraft.core.Registry.register(BuiltInRegistries.MENU, GosuComputersMod.id("computer"),
      new ExtendedMenuType<ComputerMenu, net.minecraft.core.BlockPos>(
        \containerId, inventory, pos -> new ComputerMenu(containerId, inventory, pos),
        net.minecraft.core.BlockPos.STREAM_CODEC))
  }

  static function computerType(): ExtendedMenuType<ComputerMenu, net.minecraft.core.BlockPos> { return COMPUTER }
}
