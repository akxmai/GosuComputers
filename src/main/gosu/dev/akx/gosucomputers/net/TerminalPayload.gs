package dev.akx.gosucomputers.net

uses dev.akx.gosucomputers.GosuComputersMod
uses net.minecraft.network.RegistryFriendlyByteBuf
uses net.minecraft.network.codec.StreamCodec
uses net.minecraft.network.protocol.common.custom.CustomPacketPayload
uses net.minecraft.network.protocol.common.custom.CustomPacketPayload.Type
uses net.minecraft.core.BlockPos

/** One bounded payload type used for terminal polling and submitted input. */
class TerminalPayload implements CustomPacketPayload {
  static final var TYPE: Type<TerminalPayload> = new Type<TerminalPayload>(GosuComputersMod.id("terminal"))
  static final var CODEC: StreamCodec<RegistryFriendlyByteBuf, TerminalPayload> = StreamCodec.of(
    \buffer, payload -> {
      buffer.writeBlockPos(payload.position)
      buffer.writeVarInt(payload.action)
      buffer.writeUtf(payload.text, 8192)
      buffer.writeVarInt(payload.keyCode)
    },
    \buffer -> new TerminalPayload(buffer.readBlockPos(), buffer.readVarInt(), buffer.readUtf(8192), buffer.readVarInt()))

  static function payloadType(): Type<TerminalPayload> { return TYPE }
  static function streamCodec(): StreamCodec<RegistryFriendlyByteBuf, TerminalPayload> { return CODEC }

  /** 0 polls output; 1 submits a line; 2 is a server output update. */
  var action: int
  var position: BlockPos
  var text: String
  var keyCode: int

  construct(initialPosition: BlockPos, initialAction: int, initialText: String) {
    this(initialPosition, initialAction, initialText, 0)
  }

  construct(initialPosition: BlockPos, initialAction: int, initialText: String, initialKeyCode: int) {
    this.position = initialPosition
    this.action = initialAction
    this.text = initialText == null ? "" : initialText
    this.keyCode = initialKeyCode
  }

  function getAction(): int { return action }
  function getPosition(): BlockPos { return position }
  function getText(): String { return text }
  function getKeyCode(): int { return keyCode }

  override function type(): Type<CustomPacketPayload> {
    return TYPE
  }
}
