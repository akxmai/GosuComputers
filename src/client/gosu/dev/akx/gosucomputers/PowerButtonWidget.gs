package dev.akx.gosucomputers

uses dev.akx.gosucomputers.net.ComputerPayload
uses net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking
uses net.minecraft.client.gui.GuiGraphicsExtractor
uses net.minecraft.client.gui.components.AbstractWidget
uses net.minecraft.client.gui.narration.NarrationElementOutput
uses net.minecraft.client.input.MouseButtonEvent
uses net.minecraft.core.BlockPos
uses net.minecraft.network.chat.Component

/** Click target for the skinned case power button; rendering stays in ComputerScreen. */
class PowerButtonWidget extends AbstractWidget {
  private var _position: BlockPos

  construct(x: int, y: int, position: BlockPos) {
    super(x, y, 18, 18, Component.literal("Power"))
    _position = position
  }

  override function onClick(event: MouseButtonEvent, doubleClick: boolean) {
    ClientPlayNetworking.send(new ComputerPayload(_position, 1, 0))
  }

  override protected function extractWidgetRenderState(graphics: GuiGraphicsExtractor, mouseX: int, mouseY: int, partialTick: float) {
    // The themed power sprite is drawn by ComputerScreen.
  }

  override protected function updateWidgetNarration(output: NarrationElementOutput) {
    defaultButtonNarrationText(output)
  }
}
