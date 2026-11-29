package dev.akx.gosucomputers.os

uses gw.lang.reflect.gs.IGosuProgram
uses gw.lang.reflect.gs.ExecutionBudget

class GosuOS {
  static final var VERSION = "0.1.0"
  static final var INITIAL_EEPROM_PROGRAM = "return \"GosuOS ${VERSION} boot complete. Runtime ready.\""

  static function initialEepromProgram(): String { return INITIAL_EEPROM_PROGRAM }

  static function boot(program: String, allocationLimitBytes: long, controller: ExecutionBudget.Controller): String {
    // Compile before opening the runtime budget, then meter only program execution.
    var instance = IGosuProgram.Runner.getProgramInstance(program)
    var budget = ExecutionBudget.enterParent(controller, allocationLimitBytes)
    try {
      var result = instance.evaluate(null)
      var output = result == null ? "null" : result.toString()
      budget.verify()
      return output
    } finally {
      budget.close()
    }
  }
}
