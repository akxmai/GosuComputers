package dev.akx.gosucomputers.menu

uses dev.akx.gosucomputers.block.ComputerBlockEntity
uses dev.akx.gosucomputers.item.ComputerComponentItem
uses net.minecraft.core.BlockPos
uses net.minecraft.world.Container
uses net.minecraft.world.entity.player.Inventory
uses net.minecraft.world.entity.player.Player
uses net.minecraft.world.inventory.AbstractContainerMenu
uses net.minecraft.world.inventory.Slot
uses net.minecraft.world.item.ItemStack

/** Server-authoritative computer component slots plus the player's normal inventory. */
class ComputerMenu extends AbstractContainerMenu {
  static final var BAY_X = new int[] {98, 98, 120, 142, 120, 120, 48}
  static final var BAY_Y = new int[] {16, 34, 34, 16, 16, 52, 34}
  private var _computer: ComputerBlockEntity

  construct(menuId: int, playerInventory: Inventory, position: BlockPos) {
    this(menuId, playerInventory, computerAt(playerInventory, position))
  }

  construct(menuId: int, playerInventory: Inventory, computer: ComputerBlockEntity) {
    super(DeviceMenus.computerType(), menuId)
    _computer = computer
    for (slot in 0..6) {
      addSlot(new ComputerComponentSlot(_computer, slot, BAY_X[slot] + 1, BAY_Y[slot] + 1))
    }
    // Main inventory then hotbar, matching the vanilla click and shift-click order.
    for (row in 0..2) {
      for (column in 0..8) {
        addSlot(new Slot(playerInventory, 9 + row * 9 + column, 8 + column * 18, 84 + row * 18))
      }
    }
    for (column in 0..8) {
      addSlot(new Slot(playerInventory, column, 8 + column * 18, 142))
    }
  }

  private static function computerAt(inventory: Inventory, position: BlockPos): ComputerBlockEntity {
    var level = inventory.player.level()
    var entity = level == null ? null : level.getBlockEntity(position)
    if (!(entity typeis ComputerBlockEntity)) {
      throw new IllegalStateException("Computer block entity was missing while opening its menu at " + position)
    }
    return entity as ComputerBlockEntity
  }

  function position(): BlockPos { return _computer.getBlockPos() }

  override function quickMoveStack(player: Player, index: int): ItemStack {
    if (index < 0 || index >= slots.size()) { return ItemStack.EMPTY }
    var slot = slots.get(index)
    if (slot == null || !slot.hasItem()) { return ItemStack.EMPTY }
    var source = slot.getItem()
    var original = source.copy()

    if (index < 7) {
      if (!moveItemStackTo(source, 7, 43, true)) { return ItemStack.EMPTY }
    } else {
      if (!moveItemStackTo(source, 0, 7, false)) {
        if (index < 34) {
          if (!moveItemStackTo(source, 34, 43, false)) { return ItemStack.EMPTY }
        } else if (!moveItemStackTo(source, 7, 34, false)) {
          return ItemStack.EMPTY
        }
      }
    }

    if (source.isEmpty()) {
      slot.setByPlayer(ItemStack.EMPTY)
    } else {
      slot.setChanged()
    }
    slot.onTake(player, source)
    return original
  }

  override function clickMenuButton(player: Player, buttonId: int): boolean {
    if (buttonId != 0) { return false }
    if (!_computer.stillValid(player)) {
      player.sendSystemMessage(net.minecraft.network.chat.Component.literal("Too far from the computer to use it."))
      return true
    }
    if (!_computer.togglePower()) {
      player.sendSystemMessage(net.minecraft.network.chat.Component.literal(_computer.startFailureReason()))
    }
    return true
  }

  override function stillValid(player: Player): boolean {
    return _computer != null && _computer.stillValid(player)
  }
}
