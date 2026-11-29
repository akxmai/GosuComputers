package dev.akx.gosucomputers

uses gw.lang.Gosu
uses gw.lang.reflect.gs.BytecodeOptions
uses gw.lang.reflect.gs.IGosuProgram
uses net.fabricmc.api.ModInitializer
uses net.minecraft.resources.Identifier
uses dev.akx.gosucomputers.block.DeviceBlocks
uses dev.akx.gosucomputers.os.GosuComputersConfig
uses dev.akx.gosucomputers.net.TerminalNetworking
uses dev.akx.gosucomputers.net.ComputerNetworking
uses dev.akx.gosucomputers.menu.DeviceMenus
uses org.slf4j.LoggerFactory

class GosuComputersMod implements ModInitializer {
  static final var MOD_ID = "gosucomputers"
  static final var LOGGER = LoggerFactory.getLogger(MOD_ID)

  override function onInitialize() {
    LOGGER.warn("USER CODE MAY BE MALICIOUS AND STEAL YOUR DATA. BE CAREFUL.")
    GosuComputersConfig.load()
    DeviceBlocks.initialize()
    DeviceMenus.initialize()
    TerminalNetworking.initialize()
    ComputerNetworking.initialize()
    BytecodeOptions.setSingleServingLoader(true)
    BytecodeOptions.setExecutionBudgetEnabled(true)
    Gosu.init()
    try {
      var result = IGosuProgram.Runner.runProgram("return 6 * 7")
      LOGGER.info("Gosu runtime smoke test returned {}", result)
    } catch (e: Exception) {
      throw new IllegalStateException("Gosu runtime smoke test failed", e)
    }
  }

  static function id(path: String): Identifier {
    return Identifier.fromNamespaceAndPath(MOD_ID, path)
  }
}
