package dev.akx.gosucomputers

uses dev.akx.gosucomputers.menu.ComputerMenu
uses dev.akx.gosucomputers.net.ComputerPayload
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.minecraft.client.gui.GuiGraphicsExtractor
uses net.minecraft.client.gui.screens.Screen
uses net.minecraft.client.gui.screens.inventory.AbstractContainerScreen
uses net.minecraft.client.renderer.RenderPipelines
uses net.minecraft.network.chat.Component
uses net.minecraft.world.entity.player.Inventory

/** Original OpenComputers case art with vanilla component and player inventory slots. */
class ComputerScreen extends AbstractContainerScreen<ComputerMenu> {
  private static final var BAY_X = new int[] {98, 98, 120, 142, 120, 120, 48}
  private static final var BAY_Y = new int[] {16, 34, 34, 16, 16, 52, 34}
  private var _status = "OFF"
  private var _ticks = 0

  construct(computerMenu: ComputerMenu, inventory: Inventory, screenTitle: Component) {
    super(computerMenu, inventory, screenTitle, 176, 166)
    titleLabelX = 8
    titleLabelY = 6
    inventoryLabelY = -1000
  }

  function position(): net.minecraft.core.BlockPos { return menu.position() }
  function setStatus(value: String) { _status = value == null ? "OFF" : value }

  override protected function init() {
    super.init()
    var widget: PowerButtonWidget = new PowerButtonWidget(leftPos + 70, topPos + 33, position())
    (this as Screen).addWidget(widget)
  }

  override function containerTick() {
    super.containerTick()
    _ticks++
    if (_ticks >= 10) {
      _ticks = 0
      ClientPlayNetworking.send(new ComputerPayload(position(), 0, 0))
    }
  }

  override function extractContents(graphics: GuiGraphicsExtractor, mouseX: int, mouseY: int, partialTick: float) {
    graphics.fill(0, 0, width, height, 0x90000000 as int)
    var background = GosuComputersMod.id("textures/gui/background.png")
    var computerOverlay = GosuComputersMod.id("textures/gui/computer.png")
    graphics.blit(RenderPipelines.GUI_TEXTURED, background, leftPos, topPos, 0.0f, 0.0f,
        imageWidth, imageHeight, 176, 166, 256, 256)
    graphics.blit(RenderPipelines.GUI_TEXTURED, computerOverlay, leftPos, topPos, 0.0f, 0.0f,
        imageWidth, imageHeight, 176, 166, 256, 256)
    var componentSlotTexture = GosuComputersMod.id("textures/gui/slot.png")
    for (slot in 0..6) {
      graphics.blit(RenderPipelines.GUI_TEXTURED, componentSlotTexture,
          leftPos + BAY_X[slot], topPos + BAY_Y[slot], 0.0f, 0.0f,
          18, 18, 18, 18, 18, 18)
    }
    super.extractContents(graphics, mouseX, mouseY, partialTick)

    var x = leftPos + 70
    var y = topPos + 33
    var texture = GosuComputersMod.id("textures/gui/button_power.png")
    var running = _status == "RUNNING" || _status == "BOOTING"
    var hovered = isPowerButton(mouseX, mouseY)
    var u = running ? 18 : 0
    var v = hovered ? 18 : 0
    graphics.blit(RenderPipelines.GUI_TEXTURED, texture, x, y, u as float, v as float,
        18, 18, 18, 18, 36, 36)
    if (hovered) {
      var state = running ? "Running" : "Stopped"
      graphics.setTooltipForNextFrame(font, Component.literal("Computer power: " + state), mouseX, mouseY)
    }
  }

  function isPowerButton(mouseX: double, mouseY: double): boolean {
    return mouseX >= leftPos + 70 && mouseX < leftPos + 88 && mouseY >= topPos + 33 && mouseY < topPos + 51
  }

  override property get PauseScreen(): boolean { return false }

  override function onClose() {
    super.onClose()
    GosuComputersClient.setActiveComputerScreen(null)
  }
}
