package dev.akx.gosucomputers

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.net.ComputerPayload
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.minecraft.client.Minecraft
uses net.minecraft.client.gui.GuiGraphicsExtractor
uses net.minecraft.client.gui.screens.Screen
uses net.minecraft.client.input.MouseButtonEvent
uses net.minecraft.core.BlockPos
uses net.minecraft.network.chat.Component
uses net.minecraft.world.item.ItemStack

/** Component bay screen. Inventory actions are validated and applied by the server. */
class ComputerScreen extends Screen {
  private static final var SLOT_NAMES = new String[] {"GPU A", "GPU B", "RAM A", "HARD DRIVE", "CPU", "RAM B", "EEPROM"}
  private static final var COMPONENT_SLOTS = new int[] {0, 1, 2, 3, 4, 5, 6}
  private var _position: BlockPos
  private var _status = "Checking computer..."
  private var _ticks = 0

  construct(position: BlockPos) {
    super(Component.literal("Gosu Computer"))
    _position = position
  }

  function position(): BlockPos { return _position }
  function setStatus(value: String) { _status = value == null ? "Unknown" : value }

  override function tick() {
    super.tick()
    _ticks++
    if (_ticks >= 10) {
      _ticks = 0
      ClientPlayNetworking.send(new ComputerPayload(_position, 0, 0))
    }
  }

  override function mouseClicked(event: MouseButtonEvent, doubleClick: boolean): boolean {
    if (event.button() != 0) { return super.mouseClicked(event, doubleClick) }
    var left = (width - 360) / 2
    var top = (height - 246) / 2
    var mouseX = event.x() as int
    var mouseY = event.y() as int

    // Click a populated bay to eject that exact component.
    for (bayIndex in 0..6) {
      var col = bayIndex % 4
      var row = bayIndex / 4
      var x = left + 12 + col * 84
      var y = top + 38 + row * 48
      if (mouseX >= x && mouseX < x + 80 && mouseY >= y && mouseY < y + 42) {
        var computer = currentComputer()
        if (computer != null && !computer.componentAt(COMPONENT_SLOTS[bayIndex]).isEmpty()) {
          ClientPlayNetworking.send(new ComputerPayload(_position, 3, COMPONENT_SLOTS[bayIndex]))
        }
        return true
      }
    }

    // Click a hotbar item to install it in the first compatible free bay.
    var hotbarY = top + 171
    if (mouseY >= hotbarY && mouseY < hotbarY + 30) {
      var hotbarX = left + 12
      for (slot in 0..8) {
        var x = hotbarX + slot * 36
        if (mouseX >= x && mouseX < x + 30) {
          ClientPlayNetworking.send(new ComputerPayload(_position, 2, slot))
          return true
        }
      }
    }

    if (mouseY >= top + 211 && mouseY < top + 237) {
      if (mouseX >= left + 12 && mouseX < left + 142) {
        ClientPlayNetworking.send(new ComputerPayload(_position, 1, 0))
        return true
      }
      if (mouseX >= left + 218 && mouseX < left + 348) {
        ClientPlayNetworking.send(new ComputerPayload(_position, 4, 0))
        return true
      }
    }
    return super.mouseClicked(event, doubleClick)
  }

  override function extractRenderState(graphics: GuiGraphicsExtractor, mouseX: int, mouseY: int, partialTick: float) {
    var left = (width - 360) / 2
    var top = (height - 246) / 2
    graphics.fill(0, 0, width, height, 0xA0000000 as int)
    graphics.fill(left, top, left + 360, top + 246, 0xFF171B20 as int)
    graphics.outline(left, top, 360, 246, 0xFF8C969F as int)
    graphics.fill(left + 1, top + 1, left + 359, top + 28, 0xFF29323B as int)
    graphics.text(font, "COMPUTER CASE", left + 12, top + 8, 0xFFE5E9ED as int)
    graphics.text(font, _status, left + 212, top + 8, 0xFFB5C2CC as int)

    var computer = currentComputer()
    for (bayIndex in 0..6) {
      var col = bayIndex % 4
      var row = bayIndex / 4
      var x = left + 12 + col * 84
      var y = top + 38 + row * 48
      graphics.fill(x, y, x + 80, y + 42, 0xFF20262C as int)
      graphics.outline(x, y, 80, 42, 0xFF59636D as int)
      graphics.text(font, SLOT_NAMES[bayIndex], x + 4, y + 4, 0xFF9FAEB9 as int)
      var component = computer == null ? ItemStack.EMPTY : computer.componentAt(COMPONENT_SLOTS[bayIndex])
      if (!component.isEmpty()) {
        graphics.item(component, x + 5, y + 20)
        var displayName = component.getHoverName().getString()
        if (displayName.length() > 12) { displayName = displayName.substring(0, 12) }
        graphics.text(font, displayName, x + 25, y + 24, 0xFFE5E9ED as int)
      } else {
        graphics.text(font, "Empty", x + 7, y + 24, 0xFF69747D as int)
      }
    }

    graphics.text(font, "HOTBAR — click a component item to install", left + 12, top + 142, 0xFF9FAEB9 as int)
    var player = Minecraft.getInstance().player
    if (player != null) {
      for (slot in 0..8) {
        var x = left + 12 + slot * 36
        var y = top + 171
        graphics.fill(x, y, x + 30, y + 30, 0xFF20262C as int)
        graphics.outline(x, y, 30, 30, 0xFF59636D as int)
        var stack = player.getInventory().getItem(slot)
        if (!stack.isEmpty()) { graphics.item(stack, x + 7, y + 7) }
      }
    }

    button(graphics, left + 12, top + 211, 130, "Toggle power")
    button(graphics, left + 218, top + 211, 130, "Eject all")
    graphics.text(font, "Click installed parts to eject them", left + 12, top + 197, 0xFF7D8A94 as int)
    super.extractRenderState(graphics, mouseX, mouseY, partialTick)
  }

  private function button(graphics: GuiGraphicsExtractor, x: int, y: int, buttonWidth: int, label: String) {
    graphics.fill(x, y, x + buttonWidth, y + 26, 0xFF37434D as int)
    graphics.outline(x, y, buttonWidth, 26, 0xFF82909B as int)
    graphics.text(font, label, x + 10, y + 9, 0xFFE5E9ED as int)
  }

  private function currentComputer(): ComputerBlockEntity {
    var level = Minecraft.getInstance().level
    var entity = level == null ? null : level.getBlockEntity(_position)
    return entity typeis ComputerBlockEntity ? entity : null
  }

  override property get PauseScreen(): boolean { return false }

  override function onClose() {
    super.onClose()
    GosuComputersClient.setActiveComputerScreen(null)
  }
}
