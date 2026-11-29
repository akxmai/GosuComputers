package dev.akx.gosucomputers.net

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.block.DeviceBlocks
uses dev.akx.gosucomputers.item.ComputerComponentItem
uses net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry
uses net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking
uses net.minecraft.world.level.block.Block

class ComputerNetworking {
  static function initialize() {
    PayloadTypeRegistry.serverboundPlay().register(ComputerPayload.payloadType(), ComputerPayload.streamCodec())
    PayloadTypeRegistry.clientboundPlay().register(ComputerPayload.payloadType(), ComputerPayload.streamCodec())
    ServerPlayNetworking.registerGlobalReceiver(ComputerPayload.payloadType(), \payload, context -> {
      var player = context.player()
      var level = player.level()
      var pos = payload.getPosition()
      if (pos.distToCenterSqr(player.position()) > 64 ||
          !level.getBlockState(pos).is(DeviceBlocks.computerBlock())) {
        return
      }
      var entity = level.getBlockEntity(pos)
      if (!(entity typeis ComputerBlockEntity)) { return }
      var computer = entity as ComputerBlockEntity
      var action = payload.getAction()
      if (action == 1) {
        if (computer.togglePower()) {
          player.sendSystemMessage(net.minecraft.network.chat.Component.literal("Computer " + computer.runtimeStatus().toLowerCase() + "."))
        } else {
          player.sendSystemMessage(net.minecraft.network.chat.Component.literal(computer.startFailureReason()))
        }
      } else if (action == 2) {
        var inventorySlot = payload.getArgument()
        if (inventorySlot >= 0 && inventorySlot < 36) {
          var held = player.getInventory().getItem(inventorySlot)
          if (!held.isEmpty() && (held.getItem() typeis ComputerComponentItem) && computer.installComponent(held) >= 0) {
            if (!player.isCreative()) { held.shrink(1) }
            computer.syncToClient()
          }
        }
      } else if (action == 3) {
        var removed = computer.removeComponent(payload.getArgument())
        if (!removed.isEmpty()) {
          if (!player.getInventory().add(removed)) { Block.popResource(level, pos, removed) }
          computer.syncToClient()
        }
      } else if (action == 4) {
        var removedComponents = computer.removeAllComponents()
        for (stack in removedComponents) {
          if (!player.getInventory().add(stack)) { Block.popResource(level, pos, stack) }
        }
        computer.syncToClient()
      }
      ServerPlayNetworking.send(player, new ComputerPayload(pos, 5, 0, computer.runtimeStatus()))
    })
  }
}
