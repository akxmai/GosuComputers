package dev.akx.gosucomputers.block

uses dev.akx.gosucomputers.GosuComputersMod
uses dev.akx.gosucomputers.item.DeviceItems
uses net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents
uses net.minecraft.core.registries.BuiltInRegistries
uses net.minecraft.core.registries.Registries
uses net.minecraft.resources.ResourceKey
uses net.minecraft.world.item.BlockItem
uses net.minecraft.world.item.CreativeModeTabs
uses net.minecraft.world.item.Item
uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.state.BlockBehaviour

class DeviceBlocks {
  private static final var COMPUTER: Block = registerBlock("computer", new ComputerBlock(properties("computer")))
  private static final var DISPLAY: Block = registerBlock("display", new DisplayBlock(properties("display")))
  private static final var KEYBOARD: Block = registerBlock("keyboard", new KeyboardBlock(properties("keyboard").noOcclusion()))

  static function computerBlock(): Block { return COMPUTER }
  static function displayBlock(): Block { return DISPLAY }
  static function keyboardBlock(): Block { return KEYBOARD }

  static function initialize() {
    ComputerBlockEntity.initialize()
    DisplayBlockEntity.initialize()
    DeviceItems.initialize()
    CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.REDSTONE_BLOCKS).register(\output -> {
      output.accept(computerBlock())
      output.accept(displayBlock())
      output.accept(keyboardBlock())
    })
  }

  private static function properties(path: String): BlockBehaviour.Properties {
    var id = GosuComputersMod.id(path)
    return BlockBehaviour.Properties.of().strength(2.0f).setId(ResourceKey.create(Registries.BLOCK, id))
  }

  private static function registerBlock(path: String, componentBlock: Block): Block {
    var id = GosuComputersMod.id(path)
    var itemProperties = new Item.Properties().setId(ResourceKey.create(Registries.ITEM, id))
    net.minecraft.core.Registry.register(BuiltInRegistries.BLOCK, id, componentBlock)
    net.minecraft.core.Registry.register(BuiltInRegistries.ITEM, id, new BlockItem(componentBlock, itemProperties))
    return componentBlock
  }
}
