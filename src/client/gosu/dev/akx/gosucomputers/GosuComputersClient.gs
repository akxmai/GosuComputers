package dev.akx.gosucomputers

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.block.DeviceBlocks
uses dev.akx.gosucomputers.block.DisplayBlockEntity
uses dev.akx.gosucomputers.client.DisplayBlockEntityRenderer
uses dev.akx.gosucomputers.net.TerminalPayload
uses dev.akx.gosucomputers.net.ComputerPayload
uses net.fabricmc.api.ClientModInitializer
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.fabricmc.fabric.api.event.player.UseBlockCallback
uses net.minecraft.client.renderer.blockentity.BlockEntityRenderers
uses net.minecraft.client.Minecraft
uses net.minecraft.core.BlockPos
uses net.minecraft.core.Direction
uses net.minecraft.world.InteractionResult
uses net.minecraft.world.level.Level
uses net.minecraft.world.level.block.state.properties.BlockStateProperties

class GosuComputersClient implements ClientModInitializer {
  private static var _activeTerminal: TerminalScreen
  private static var _activeComputerScreen: ComputerScreen

  static function activeTerminal(): TerminalScreen { return _activeTerminal }
  static function setActiveTerminal(screen: TerminalScreen) { _activeTerminal = screen }
  static function activeComputerScreen(): ComputerScreen { return _activeComputerScreen }
  static function setActiveComputerScreen(screen: ComputerScreen) { _activeComputerScreen = screen }

  override function onInitializeClient() {
    BlockEntityRenderers.register(DisplayBlockEntity.entityType(), \context -> new DisplayBlockEntityRenderer(context))

    ClientPlayNetworking.registerGlobalReceiver(TerminalPayload.payloadType(), \payload, context -> {
      if (payload.getAction() == 2) {
        context.client().execute(\ -> {
          var screen = activeTerminal()
          if (screen != null && screen.displayPosition().equals(payload.getPosition())) {
            screen.updateOutput(payload.getText())
          }
        })
      }
    })

    ClientPlayNetworking.registerGlobalReceiver(ComputerPayload.payloadType(), \payload, context -> {
      if (payload.getAction() == 5) {
        context.client().execute(\ -> {
          var screen = activeComputerScreen()
          if (screen != null && screen.position().equals(payload.getPosition())) {
            screen.setStatus(payload.getText())
          }
        })
      }
    })

    UseBlockCallback.EVENT.register(\player, level, hand, hit -> {
      if (!level.isClientSide()) {
        return InteractionResult.PASS
      }
      var clickedPos = hit.getBlockPos()
      var clickedBlock = level.getBlockState(clickedPos)
      if (clickedBlock.is(DeviceBlocks.computerBlock()) && player.getItemInHand(hand).isEmpty()) {
        if (level.isClientSide()) {
          var screen = new ComputerScreen(clickedPos)
          setActiveComputerScreen(screen)
          Minecraft.getInstance().setScreenAndShow(screen)
          ClientPlayNetworking.send(new ComputerPayload(clickedPos, 0, 0))
        }
        return InteractionResult.SUCCESS
      }
      var displayPos: BlockPos = null
      if (clickedBlock.is(DeviceBlocks.displayBlock())) {
        displayPos = clickedPos
      } else if (clickedBlock.is(DeviceBlocks.keyboardBlock())) {
        displayPos = findDisplayForKeyboard(level, clickedPos)
      }
      if (displayPos == null || !hasComputerAndKeyboard(level, displayPos)) {
        return InteractionResult.PASS
      }
      var screen = new TerminalScreen(displayPos)
      setActiveTerminal(screen)
      Minecraft.getInstance().setScreenAndShow(screen)
      ClientPlayNetworking.send(new TerminalPayload(displayPos, 0, ""))
      return InteractionResult.SUCCESS
    })
  }

  private function findDisplayForKeyboard(level: Level, keyboardPos: BlockPos): BlockPos {
    var keyboardState = level.getBlockState(keyboardPos)
    var preferred = keyboardPos.relative(keyboardState.getValue(BlockStateProperties.FACING).getOpposite())
    if (level.getBlockState(preferred).is(DeviceBlocks.displayBlock())) {
      return preferred
    }
    for (direction in Direction.values()) {
      var adjacent = keyboardPos.relative(direction)
      if (level.getBlockState(adjacent).is(DeviceBlocks.displayBlock())) {
        return adjacent
      }
      if (level.getBlockEntity(adjacent) typeis ComputerBlockEntity) {
        for (computerDirection in Direction.values()) {
          var displayPos = adjacent.relative(computerDirection)
          if (level.getBlockState(displayPos).is(DeviceBlocks.displayBlock())) {
            return displayPos
          }
        }
      }
    }
    return null
  }

  /** The display has to reach a computer, and a keyboard may reach either block. */
  private function hasComputerAndKeyboard(level: Level, displayPos: BlockPos): boolean {
    var computerPositions = new java.util.ArrayList<BlockPos>()
    for (direction in Direction.values()) {
      var adjacent = displayPos.relative(direction)
      if (level.getBlockEntity(adjacent) typeis ComputerBlockEntity) {
        computerPositions.add(adjacent)
      }
    }
    if (computerPositions.isEmpty()) {
      return false
    }
    for (direction in Direction.values()) {
      if (level.getBlockState(displayPos.relative(direction)).is(DeviceBlocks.keyboardBlock())) {
        return true
      }
    }
    for (computerPos in computerPositions) {
      for (direction in Direction.values()) {
        if (level.getBlockState(computerPos.relative(direction)).is(DeviceBlocks.keyboardBlock())) {
          return true
        }
      }
    }
    return false
  }
}
