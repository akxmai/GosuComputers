package dev.akx.gosucomputers.block

uses net.minecraft.core.BlockPos
uses net.minecraft.core.Direction
uses net.minecraft.world.item.context.BlockPlaceContext
uses net.minecraft.world.level.BlockGetter
uses net.minecraft.world.level.block.Block
uses net.minecraft.world.level.block.state.BlockState
uses net.minecraft.world.level.block.state.BlockBehaviour
uses net.minecraft.world.level.block.state.StateDefinition
uses net.minecraft.world.level.block.state.properties.BlockStateProperties
uses net.minecraft.world.level.block.state.properties.IntegerProperty
uses net.minecraft.world.level.block.state.properties.Property
uses net.minecraft.world.phys.shapes.CollisionContext
uses net.minecraft.world.phys.shapes.Shapes
uses net.minecraft.world.phys.shapes.VoxelShape

class KeyboardBlock extends ComputerComponentBlock {
  private static final var HORIZONTAL_ROTATION: IntegerProperty = IntegerProperty.create("horizontal_rotation", 0, 3)
  private static final var NORTH_SHAPE: VoxelShape = Shapes.box(1.0 / 16.0, 4.0 / 16.0, 15.0 / 16.0, 15.0 / 16.0, 12.0 / 16.0, 1.0)
  private static final var SOUTH_SHAPE: VoxelShape = Shapes.box(1.0 / 16.0, 4.0 / 16.0, 0.0, 15.0 / 16.0, 12.0 / 16.0, 1.0 / 16.0)
  private static final var EAST_SHAPE: VoxelShape = Shapes.box(0.0, 4.0 / 16.0, 1.0 / 16.0, 1.0 / 16.0, 12.0 / 16.0, 15.0 / 16.0)
  private static final var WEST_SHAPE: VoxelShape = Shapes.box(15.0 / 16.0, 4.0 / 16.0, 1.0 / 16.0, 1.0, 12.0 / 16.0, 15.0 / 16.0)
  private static final var UP_SHAPE: VoxelShape = Shapes.box(1.0 / 16.0, 0.0, 4.0 / 16.0, 15.0 / 16.0, 1.0 / 16.0, 12.0 / 16.0)
  private static final var UP_ROTATED_SHAPE: VoxelShape = Shapes.box(4.0 / 16.0, 0.0, 1.0 / 16.0, 12.0 / 16.0, 1.0 / 16.0, 15.0 / 16.0)
  private static final var DOWN_SHAPE: VoxelShape = Shapes.box(1.0 / 16.0, 15.0 / 16.0, 4.0 / 16.0, 15.0 / 16.0, 1.0, 12.0 / 16.0)
  private static final var DOWN_ROTATED_SHAPE: VoxelShape = Shapes.box(4.0 / 16.0, 15.0 / 16.0, 1.0 / 16.0, 12.0 / 16.0, 1.0, 15.0 / 16.0)
  construct(blockProperties: BlockBehaviour.Properties) {
    super(blockProperties)
    registerDefaultState(defaultBlockState()
      .setValue(BlockStateProperties.FACING, Direction.NORTH)
      .setValue(HORIZONTAL_ROTATION, 0))
  }

  override function componentType(): String { return "keyboard" }

  override function getStateForPlacement(context: BlockPlaceContext): BlockState {
    var facing = context.getClickedFace()
    var horizontalFacing = Direction.NORTH
    if (facing == Direction.UP || facing == Direction.DOWN) {
      horizontalFacing = context.getHorizontalDirection().getOpposite()
    }
    return defaultBlockState()
      .setValue(BlockStateProperties.FACING, facing)
      .setValue(HORIZONTAL_ROTATION, rotationFor(horizontalFacing))
  }

  override function createBlockStateDefinition(builder: StateDefinition.Builder<Block, BlockState>) {
    super.createBlockStateDefinition(builder)
    builder.add(new Property[] { BlockStateProperties.FACING })
    builder.add(new Property[] { HORIZONTAL_ROTATION })
  }

  override function getShape(state: BlockState, world: BlockGetter, pos: BlockPos, context: CollisionContext): VoxelShape {
    return shapeFor(state.getValue(BlockStateProperties.FACING), state.getValue(HORIZONTAL_ROTATION))
  }

  override function getCollisionShape(state: BlockState, world: BlockGetter, pos: BlockPos, context: CollisionContext): VoxelShape {
    return shapeFor(state.getValue(BlockStateProperties.FACING), state.getValue(HORIZONTAL_ROTATION))
  }

  private function shapeFor(facing: Direction, horizontalRotation: int): VoxelShape {
    switch (facing) {
      case Direction.NORTH: return NORTH_SHAPE
      case Direction.SOUTH: return SOUTH_SHAPE
      case Direction.EAST: return EAST_SHAPE
      case Direction.WEST: return WEST_SHAPE
      case Direction.UP: return horizontalShape(UP_SHAPE, UP_ROTATED_SHAPE, horizontalRotation)
      case Direction.DOWN: return horizontalShape(DOWN_SHAPE, DOWN_ROTATED_SHAPE, horizontalRotation)
    }
  }

  private function horizontalShape(defaultShape: VoxelShape, rotatedShape: VoxelShape, horizontalRotation: int): VoxelShape {
    if (horizontalRotation == 1 || horizontalRotation == 3) {
      return rotatedShape
    }
    return defaultShape
  }

  private function rotationFor(direction: Direction): int {
    switch (direction) {
      case Direction.EAST: return 1
      case Direction.SOUTH: return 2
      case Direction.WEST: return 3
      default: return 0
    }
  }
}
