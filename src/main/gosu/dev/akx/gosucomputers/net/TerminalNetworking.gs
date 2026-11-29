package dev.akx.gosucomputers.net

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.block.DeviceBlocks
uses net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry
uses net.fabricmc.fabric.api.networking.v1.ServerPlayNetworking
uses net.minecraft.core.BlockPos
uses net.minecraft.core.Direction
uses net.minecraft.world.level.Level
uses net.minecraft.world.entity.player.Player

class TerminalNetworking {
  static function initialize() {
    PayloadTypeRegistry.serverboundPlay().register(TerminalPayload.payloadType(), TerminalPayload.streamCodec())
    PayloadTypeRegistry.clientboundPlay().register(TerminalPayload.payloadType(), TerminalPayload.streamCodec())
    ServerPlayNetworking.registerGlobalReceiver(TerminalPayload.payloadType(), \payload, context -> {
      var player = context.player()
      var computer = findAccessibleComputer(player.level(), payload.getPosition(), player)
      if (computer == null) {
        return
      }
      if (payload.getAction() == 1 && payload.getText().length() <= 256) {
        computer.submitConsoleInput(payload.getText())
      }
      if (payload.getAction() >= 3 && payload.getAction() <= 5 && payload.getText().length() <= 8) {
        computer.submitConsoleKey(payload.getAction(), payload.getKeyCode(), payload.getText())
      }
      if (payload.getAction() == 0) {
        ServerPlayNetworking.send(player,
          new TerminalPayload(payload.getPosition(), 2, computer.runtimeOutput()))
      }
    })
  }

  /** Resolves the clicked display only when a nearby keyboard and computer are connected. */
  private static function findAccessibleComputer(level: Level, displayPos: BlockPos, player: Player): ComputerBlockEntity {
    if (displayPos.distToCenterSqr(player.position()) > 64 ||
        !level.getBlockState(displayPos).is(DeviceBlocks.displayBlock())) {
      return null
    }
    var computers = new java.util.ArrayList<ComputerBlockEntity>()
    for (direction in Direction.values()) {
      var computerPos = displayPos.relative(direction)
      var blockEntity = level.getBlockEntity(computerPos)
      if (blockEntity typeis ComputerBlockEntity) {
        computers.add(blockEntity)
      }
    }
    if (computers.isEmpty()) {
      return null
    }

    for (direction in Direction.values()) {
      var keyboardPos = displayPos.relative(direction)
      if (level.getBlockState(keyboardPos).is(DeviceBlocks.keyboardBlock()) &&
          keyboardPos.distToCenterSqr(player.position()) <= 64) {
        return computers.get(0)
      }
    }
    for (computer in computers) {
      for (direction in Direction.values()) {
        var keyboardPos = computer.getBlockPos().relative(direction)
        if (level.getBlockState(keyboardPos).is(DeviceBlocks.keyboardBlock()) &&
            keyboardPos.distToCenterSqr(player.position()) <= 64) {
          return computer
        }
      }
    }
    return null
  }
}
