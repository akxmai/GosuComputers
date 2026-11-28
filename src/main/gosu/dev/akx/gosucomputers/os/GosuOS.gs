package dev.akx.gosucomputers.os

uses gw.lang.reflect.gs.IGosuProgram
uses gw.lang.reflect.gs.ExecutionBudget

class GosuOS {
  static final var VERSION = "0.1.0"
  static final var INITIAL_EEPROM_PROGRAM = "return \"GosuOS ${VERSION} boot complete. Runtime ready.\""

  static function initialEepromProgram(): String { return INITIAL_EEPROM_PROGRAM }

  static function boot(program: String, allocationLimitBytes: long, cpuQuotaNanos: long, quotaWindowNanos: long): String {
    // Compile before opening the runtime budget, then meter only program execution.
    var instance = IGosuProgram.Runner.getProgramInstance(program)
    var budget = ExecutionBudget.enter(allocationLimitBytes, cpuQuotaNanos, quotaWindowNanos)
    try {
      var result = instance.evaluate(null)
      budget.verify()
      return result.toString()
    } finally {
      budget.close()
    }
  }
}
