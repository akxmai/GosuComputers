package dev.akx.gosucomputers.client

uses dev.akx.gosucomputers.block.DisplayBlockEntity
uses net.minecraft.client.Minecraft
uses net.minecraft.client.gui.Font
uses net.minecraft.client.renderer.SubmitNodeCollector
uses net.minecraft.client.renderer.blockentity.BlockEntityRenderer
uses net.minecraft.client.renderer.blockentity.BlockEntityRendererProvider
uses net.minecraft.client.renderer.blockentity.state.BlockEntityRenderState
uses net.minecraft.client.renderer.feature.ModelFeatureRenderer
uses net.minecraft.client.renderer.state.level.CameraRenderState
uses net.minecraft.network.chat.Style
uses net.minecraft.util.FormattedCharSequence
uses net.minecraft.world.phys.Vec3
uses com.mojang.blaze3d.vertex.PoseStack
uses com.mojang.math.Axis

class DisplayBlockEntityRenderer implements BlockEntityRenderer<DisplayBlockEntity, DisplayBlockEntityRenderer.RenderState> {
  private var _font = Minecraft.getInstance().font

  construct(context: BlockEntityRendererProvider.Context) {}

  override function createRenderState(): RenderState { return new RenderState() }

  override function extractRenderState(blockEntity: DisplayBlockEntity, state: RenderState, partialTick: float,
      cameraPosition: Vec3, crumblingOverlay: ModelFeatureRenderer.CrumblingOverlay) {
    BlockEntityRenderState.extractBase(blockEntity, state, crumblingOverlay)
    state.setText(blockEntity.output())
  }

  override function submit(state: RenderState, poses: PoseStack, collector: SubmitNodeCollector,
      cameraState: CameraRenderState) {
    if (state.text() == null || state.text().isEmpty()) {
      return
    }
    var lineArray = state.text().split("\n")
    var start = Math.max(0, lineArray.length - 16)
    poses.pushPose()
    poses.translate(0.5, 0.68, -0.005)
    poses.rotate(Axis.YP, 180.0f)
    poses.translate(-0.42, 0.0, 0.0)
    poses.scale(0.0032f, -0.0032f, 0.0032f)
    var y = 0.0f
    for (lineIndex in start..(lineArray.length - 1)) {
      var line = lineArray[lineIndex]
      var formatted = FormattedCharSequence.forward(line, Style.EMPTY)
      collector.submitText(poses, 0.0f, y, formatted, false, Font.DisplayMode.SEE_THROUGH,
        state.lightCoords, 0xFF65FF77 as int, 0, 0)
      y += _font.lineHeight
    }
    poses.popPose()
  }

  static class RenderState extends BlockEntityRenderState {
    private var _text = ""
    function text(): String { return _text }
    function setText(value: String) { _text = value }
  }
}
