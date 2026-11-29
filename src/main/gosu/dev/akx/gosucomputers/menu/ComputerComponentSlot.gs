package dev.akx.gosucomputers.menu

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses net.minecraft.world.inventory.Slot
uses net.minecraft.world.item.ItemStack

/** A hardware bay holds exactly one component, including during shift-click transfers. */
class ComputerComponentSlot extends Slot {
  private var _computer: ComputerBlockEntity
  private var _componentIndex: int

  construct(computer: ComputerBlockEntity, slotIndex: int, slotX: int, slotY: int) {
    super(computer, slotIndex, slotX, slotY)
    _computer = computer
    _componentIndex = slotIndex
  }

  override function mayPlace(stack: ItemStack): boolean {
    return _computer.canPlaceItem(_componentIndex, stack)
  }

  override property get MaxStackSize(): int { return 1 }

  override function getMaxStackSize(stack: ItemStack): int { return 1 }
}
