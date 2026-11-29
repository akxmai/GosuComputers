package dev.akx.gosucomputers

uses dev.akx.gosucomputers.net.TerminalPayload
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.minecraft.client.gui.GuiGraphicsExtractor
uses net.minecraft.client.gui.screens.Screen
uses net.minecraft.client.input.CharacterEvent
uses net.minecraft.client.input.KeyEvent
uses net.minecraft.core.BlockPos
uses net.minecraft.network.chat.Component

class TerminalScreen extends Screen {
  private var _displayPosition: BlockPos
  private var _output = "Waiting for computer..."
  private var _pollTicks = 0

  construct(displayPosition: BlockPos) {
    super(Component.literal("Gosu Computer"))
    _displayPosition = displayPosition
  }

  function displayPosition(): BlockPos { return _displayPosition }

  function updateOutput(value: String) {
    _output = value == null ? "" : value
  }

  override function tick() {
    super.tick()
    _pollTicks++
    if (_pollTicks >= 5) {
      _pollTicks = 0
      ClientPlayNetworking.send(new TerminalPayload(_displayPosition, 0, ""))
    }
  }

  override function keyPressed(event: KeyEvent): boolean {
    if (event.isEscape() || event.shortcutKey() == 300) {
      return super.keyPressed(event)
    }
    ClientPlayNetworking.send(new TerminalPayload(_displayPosition, 3, "", event.shortcutKey()))
    return true
  }

  override function keyReleased(event: KeyEvent): boolean {
    if (event.isEscape() || event.shortcutKey() == 300) {
      return super.keyReleased(event)
    }
    ClientPlayNetworking.send(new TerminalPayload(_displayPosition, 4, "", event.shortcutKey()))
    return true
  }

  override function charTyped(event: CharacterEvent): boolean {
    if (event.isAllowedChatCharacter()) {
      ClientPlayNetworking.send(new TerminalPayload(_displayPosition, 5, event.codepointAsString(), 0))
      return true
    }
    return super.charTyped(event)
  }

  override function extractRenderState(graphics: GuiGraphicsExtractor, mouseX: int, mouseY: int, partialTick: float) {
    graphics.fill(0, 0, width, height, 0xD0101010 as int)
    graphics.fill(12, 12, width - 12, height - 44, 0xF0000000 as int)
    graphics.outline(12, 12, width - 24, height - 56, 0xFF777777 as int)

    var lines = _output.split("\n")
    var maxLines = (height - 80) / 10
    var start = Math.max(0, lines.length - maxLines)
    var y = 36
    for (lineIndex in start..(lines.length - 1)) {
      if (y >= height - 54) {
        break
      }
      graphics.text(font, lines[lineIndex], 20, y, 0xFFE0E0E0 as int)
      y += 10
    }

    graphics.text(font, "Keyboard input is sent to the OS; Esc closes terminal", 20, height - 18, 0xFF999999 as int)
    super.extractRenderState(graphics, mouseX, mouseY, partialTick)
  }

  override property get PauseScreen(): boolean { return false }

  override function onClose() {
    super.onClose()
    GosuComputersClient.setActiveTerminal(null)
  }
}
