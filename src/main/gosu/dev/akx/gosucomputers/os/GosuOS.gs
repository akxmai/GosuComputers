package dev.akx.gosucomputers.os

uses gw.lang.reflect.gs.IGosuProgram

class GosuOS {
  static final var VERSION = "0.1.0"
  static final var INITIAL_EEPROM_PROGRAM = "return \"GosuOS ${VERSION} boot complete. Runtime ready.\""

  static function initialEepromProgram(): String { return INITIAL_EEPROM_PROGRAM }

  static function boot(program: String): String {
    return IGosuProgram.Runner.runProgram(program).toString()
  }
}
