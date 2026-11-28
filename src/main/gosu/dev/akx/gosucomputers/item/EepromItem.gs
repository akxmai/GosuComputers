package dev.akx.gosucomputers.item

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses net.minecraft.world.InteractionResult
uses net.minecraft.world.item.Item
uses net.minecraft.world.item.context.UseOnContext

class EepromItem extends Item {
  construct(properties: Item.Properties) {
    super(properties)
  }

  override function useOn(context: UseOnContext): InteractionResult {
    var level = context.getLevel()
    var blockEntity = level.getBlockEntity(context.getClickedPos())
    if (!(blockEntity typeis ComputerBlockEntity)) {
      return InteractionResult.PASS
    }
    if (level.isClientSide()) {
      return InteractionResult.SUCCESS
    }
    var computer = blockEntity as ComputerBlockEntity
    if (!computer.installEeprom(context.getItemInHand())) {
      var player = context.getPlayer()
      if (player != null) {
        player.sendSystemMessage(net.minecraft.network.chat.Component.literal("This computer already has an EEPROM installed."))
      }
      return InteractionResult.FAIL
    }
    var player = context.getPlayer()
    if (player != null) {
      if (!player.isCreative()) {
        context.getItemInHand().shrink(1)
      }
      player.sendSystemMessage(net.minecraft.network.chat.Component.literal("EEPROM installed. Use the computer to boot GosuOS."))
    }
    return InteractionResult.SUCCESS
  }
}
