package dev.akx.gosucomputers.os

uses dev.akx.gosucomputers.api.BIOS
uses gw.lang.reflect.gs.IGosuProgram
uses gw.lang.reflect.gs.ExecutionBudget

class GosuOS {
  static final var VERSION = "0.1.0"
  static final var INITIAL_EEPROM_PROGRAM = "uses dev.akx.gosucomputers.api.BIOS\n" +
  "BIOS.Console.println(\"GosuOS ${VERSION} boot complete.\")" +
  "\nBIOS.Console.println(\"BIOS \" + BIOS.getVersion())" +
  "\nBIOS.Console.println(\"CPU tier \" + BIOS.System.cpuTier())" +
  "\nBIOS.Console.println(\"Memory \" + BIOS.System.memoryBytes() + \" bytes\")" +
  "\nBIOS.Console.println(\"Storage \" + BIOS.Storage.capacityBytes() + \" bytes\")" +
  "\nif (BIOS.Graphics.available()) { BIOS.Console.println(\"GPU \" + BIOS.Graphics.width() + \"x\" + BIOS.Graphics.height() + \" / \" + BIOS.Graphics.colorCount() + \" colors\") }" +
  "\nvar input = new StringBuffer()\nBIOS.Console.print(\"> \")\n" +
  "while (true) {\n  var key = BIOS.Keyboard.readKey()\n" +
  "  if (!key.pressed()) { continue }\n" +
  "  if (!key.character().isEmpty()) {\n" +
  "    input.append(key.character())\n    BIOS.Console.print(key.character())\n" +
  "  } else if (key.keyCode() == 259 && input.length() > 0) {\n" +
  "    input.deleteCharAt(input.length() - 1)\n    BIOS.Console.backspace()\n" +
  "  } else if (key.keyCode() == 257 || key.keyCode() == 335) {\n" +
  "    BIOS.Console.println(\"\")\n" +
  "    BIOS.Console.println(\"You typed: \" + input.toString())\n" +
  "    input.setLength(0)\n    BIOS.Console.print(\"> \")\n  }\n}"

  static function initialEepromProgram(): String { return INITIAL_EEPROM_PROGRAM }

  static function boot(program: String, allocationLimitBytes: long,
      controller: ExecutionBudget.Controller): String {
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
