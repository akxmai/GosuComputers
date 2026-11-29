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
uses net.minecraft.client.renderer.rendertype.RenderTypes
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
    state.setFrame(blockEntity.frame(), blockEntity.frameWidth(), blockEntity.frameHeight(), blockEntity.graphicsActive())
  }

  override function submit(state: RenderState, poses: PoseStack, collector: SubmitNodeCollector,
      cameraState: CameraRenderState) {
    if (state.graphicsActive() && state.frameWidth() > 0 && state.frameHeight() > 0) {
      submitFramebuffer(state, poses, collector)
      return
    }
    if (state.text() == null || state.text().isEmpty()) { return }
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

  private function submitFramebuffer(state: RenderState, poses: PoseStack, collector: SubmitNodeCollector) {
    var frame = state.frame()
    var frameWidth = state.frameWidth()
    var frameHeight = state.frameHeight()
    poses.pushPose()
    poses.translate(0.5, 0.68, -0.006)
    poses.rotate(Axis.YP, 180.0f)
    poses.translate(-0.42, 0.0, 0.0)
    poses.scale(0.84f / frameWidth, -0.52f / frameHeight, 1.0f)
    collector.submitCustomGeometry(poses, RenderTypes.debugQuads(), \pose, vertex -> {
      for (y in 0..(frameHeight - 1)) {
        for (x in 0..(frameWidth - 1)) {
          var color = (0xFF000000 as int) | (frame[y * frameWidth + x] & 0xFFFFFF)
          vertex.addVertex(pose, x as float, y as float, 0.0f).setColor(color)
          vertex.addVertex(pose, x + 1, y as float, 0.0f).setColor(color)
          vertex.addVertex(pose, x + 1, y + 1, 0.0f).setColor(color)
          vertex.addVertex(pose, x as float, y + 1, 0.0f).setColor(color)
        }
      }
    })
    poses.popPose()
  }

  static class RenderState extends BlockEntityRenderState {
    private var _text = ""
    private var _frame = new int[0]
    private var _frameWidth = 0
    private var _frameHeight = 0
    private var _graphicsActive = false
    function text(): String { return _text }
    function setText(value: String) { _text = value }
    function frame(): int[] { return _frame }
    function frameWidth(): int { return _frameWidth }
    function frameHeight(): int { return _frameHeight }
    function graphicsActive(): boolean { return _graphicsActive }
    function setFrame(value: int[], width: int, height: int, active: boolean) {
      _frame = value
      _frameWidth = width
      _frameHeight = height
      _graphicsActive = active
    }
  }
}
