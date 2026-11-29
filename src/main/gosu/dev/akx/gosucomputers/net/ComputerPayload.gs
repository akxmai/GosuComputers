package dev.akx.gosucomputers.net

uses dev.akx.gosucomputers.GosuComputersMod
uses net.minecraft.core.BlockPos
uses net.minecraft.network.RegistryFriendlyByteBuf
uses net.minecraft.network.codec.StreamCodec
uses net.minecraft.network.protocol.common.custom.CustomPacketPayload
uses net.minecraft.network.protocol.common.custom.CustomPacketPayload.Type

/** Small serverbound action/status packet for the computer case screen. */
class ComputerPayload implements CustomPacketPayload {
  static final var TYPE: Type<ComputerPayload> = new Type<ComputerPayload>(GosuComputersMod.id("computer"))
  static final var CODEC: StreamCodec<RegistryFriendlyByteBuf, ComputerPayload> = StreamCodec.of(
    \buffer, payload -> {
      buffer.writeBlockPos(payload.position)
      buffer.writeVarInt(payload.action)
      buffer.writeVarInt(payload.argument)
      buffer.writeUtf(payload.text, 64)
    },
    \buffer -> new ComputerPayload(buffer.readBlockPos(), buffer.readVarInt(), buffer.readVarInt(), buffer.readUtf(64)))

  var position: BlockPos
  var action: int
  var argument: int
  var text: String

  construct(initialPosition: BlockPos, initialAction: int, initialArgument: int) {
    this(initialPosition, initialAction, initialArgument, "")
  }

  construct(initialPosition: BlockPos, initialAction: int, initialArgument: int, initialText: String) {
    this.position = initialPosition
    this.action = initialAction
    this.argument = initialArgument
    this.text = initialText == null ? "" : initialText
  }

  static function payloadType(): Type<ComputerPayload> { return TYPE }
  static function streamCodec(): StreamCodec<RegistryFriendlyByteBuf, ComputerPayload> { return CODEC }
  function getPosition(): BlockPos { return position }
  function getAction(): int { return action }
  function getArgument(): int { return argument }
  function getText(): String { return text }

  override function type(): Type<CustomPacketPayload> { return TYPE }
}
