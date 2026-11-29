package dev.akx.gosucomputers

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.net.ComputerPayload
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.minecraft.client.Minecraft
uses net.minecraft.client.gui.GuiGraphicsExtractor
uses net.minecraft.client.gui.screens.Screen
uses net.minecraft.client.input.MouseButtonEvent
uses net.minecraft.client.renderer.RenderPipelines
uses net.minecraft.core.BlockPos
uses net.minecraft.network.chat.Component
uses net.minecraft.world.item.ItemStack

/** Case screen modeled on OpenComputers' original computer GUI and component slot layout. */
class ComputerScreen extends Screen {
  private static final var BAY_X = new int[] {98, 98, 120, 142, 120, 120, 48}
  private static final var BAY_Y = new int[] {16, 34, 34, 16, 16, 52, 34}
  private var _position: BlockPos
  private var _status = "OFF"
  private var _ticks = 0

  construct(position: BlockPos) {
    super(Component.literal("Gosu Computer"))
    _position = position
  }

  function position(): BlockPos { return _position }
  function setStatus(value: String) { _status = value == null ? "OFF" : value }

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
    var left = (width - 176) / 2
    var top = (height - 166) / 2
    var mouseX = event.x() as int
    var mouseY = event.y() as int

    // The original OpenComputers case used this power-button location.
    if (mouseX >= left + 70 && mouseX < left + 88 && mouseY >= top + 33 && mouseY < top + 51) {
      ClientPlayNetworking.send(new ComputerPayload(_position, 1, 0))
      return true
    }

    // Bay locations and ordering follow the original OpenComputers tier-one case.
    for (bayIndex in 0..6) {
      var x = left + BAY_X[bayIndex]
      var y = top + BAY_Y[bayIndex]
      if (mouseX >= x && mouseX < x + 18 && mouseY >= y && mouseY < y + 18) {
        var computer = currentComputer()
        if (computer != null && !computer.componentAt(bayIndex).isEmpty()) {
          ClientPlayNetworking.send(new ComputerPayload(_position, 3, bayIndex))
        }
        return true
      }
    }

    // Original case GUIs show the full player inventory below the component bays.
    var inventorySlot = inventorySlotAt(mouseX - left, mouseY - top)
    if (inventorySlot >= 0) {
      ClientPlayNetworking.send(new ComputerPayload(_position, 2, inventorySlot))
      return true
    }
    return super.mouseClicked(event, doubleClick)
  }

  override function extractRenderState(graphics: GuiGraphicsExtractor, mouseX: int, mouseY: int, partialTick: float) {
    var left = (width - 176) / 2
    var top = (height - 166) / 2
    graphics.fill(0, 0, width, height, 0x90000000 as int)
    var background = GosuComputersMod.id("textures/gui/background.png")
    var computerOverlay = GosuComputersMod.id("textures/gui/computer.png")
    graphics.blit(RenderPipelines.GUI_TEXTURED, background, left, top, 0.0f, 0.0f,
        176, 166, 176, 166, 256, 256)
    graphics.blit(RenderPipelines.GUI_TEXTURED, computerOverlay, left, top, 0.0f, 0.0f,
        176, 166, 176, 166, 256, 256)
    graphics.text(font, "Gosu Computer", left + 8, top + 6, 0x404040)

    var computer = currentComputer()
    for (bayIndex in 0..6) {
      var x = left + BAY_X[bayIndex]
      var y = top + BAY_Y[bayIndex]
      drawSlot(graphics, x, y)
      var component = computer == null ? ItemStack.EMPTY : computer.componentAt(bayIndex)
      if (!component.isEmpty()) {
        graphics.item(component, x + 1, y + 1)
        if (mouseX >= x && mouseX < x + 18 && mouseY >= y && mouseY < y + 18) {
          graphics.setTooltipForNextFrame(font, component, mouseX, mouseY)
        }
      }
    }

    var player = Minecraft.getInstance().player
    if (player != null) {
      for (slot in 0..35) {
        var x = inventoryX(slot)
        var y = inventoryY(slot)
        var stack = player.getInventory().getItem(slot)
        if (!stack.isEmpty()) {
          graphics.item(stack, left + x + 1, top + y + 1)
          if (mouseX >= left + x && mouseX < left + x + 18 && mouseY >= top + y && mouseY < top + y + 18) {
            graphics.setTooltipForNextFrame(font, stack, mouseX, mouseY)
          }
        }
      }
    }

    drawPowerButton(graphics, left + 70, top + 33, mouseX, mouseY)
    if (mouseX >= left + 70 && mouseX < left + 88 && mouseY >= top + 33 && mouseY < top + 51) {
      var state = _status == "RUNNING" || _status == "BOOTING" ? "Running" : "Stopped"
      graphics.setTooltipForNextFrame(font, Component.literal("Computer power: " + state), mouseX, mouseY)
    }
    super.extractRenderState(graphics, mouseX, mouseY, partialTick)
  }

  private function drawSlot(graphics: GuiGraphicsExtractor, x: int, y: int) {
    var texture = GosuComputersMod.id("textures/gui/slot.png")
    graphics.blit(RenderPipelines.GUI_TEXTURED, texture, x, y, 0.0f, 0.0f,
        18, 18, 18, 18, 18, 18)
  }

  private function drawPowerButton(graphics: GuiGraphicsExtractor, x: int, y: int, mouseX: int, mouseY: int) {
    var texture = GosuComputersMod.id("textures/gui/button_power.png")
    var isOn = _status == "RUNNING" || _status == "BOOTING"
    var hovered = mouseX >= x && mouseX < x + 18 && mouseY >= y && mouseY < y + 18
    var u = isOn ? 18 : 0
    var v = hovered ? 18 : 0
    graphics.blit(RenderPipelines.GUI_TEXTURED, texture, x, y, u as float, v as float,
        18, 18, 18, 18, 36, 36)
  }

  private function inventorySlotAt(x: int, y: int): int {
    if (x < 8 || x >= 8 + 9 * 18) { return -1 }
    if (y >= 84 && y < 84 + 3 * 18) {
      return 9 + ((y - 84) / 18) * 9 + ((x - 8) / 18)
    }
    if (y >= 142 && y < 160) {
      return (x - 8) / 18
    }
    return -1
  }

  private function inventoryX(slot: int): int {
    return slot < 9 ? 8 + slot * 18 : 8 + ((slot - 9) % 9) * 18
  }

  private function inventoryY(slot: int): int {
    return slot < 9 ? 142 : 84 + ((slot - 9) / 9) * 18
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
