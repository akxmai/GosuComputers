package dev.akx.gosucomputers.os

uses dev.akx.gosucomputers.api.BIOS
uses java.util.concurrent.atomic.AtomicReference
uses gw.lang.reflect.gs.ExecutionBudget

/** A small runtime boundary between the Minecraft computer block and Gosu execution. */
class GosuRuntime {
  private final var state = new AtomicReference<String>("OFF")
  private final var result = new AtomicReference<String>("Computer is off.")
  private final var biosSession = BIOS.createSession()

  function start(program: String, allocationLimitBytes: long, cpuQuotaNanos: long, quotaWindowNanos: long): boolean {
    if (!state.compareAndSet("OFF", "BOOTING")) {
      return false
    }
    result.set("GosuOS is booting.")

    var controller = ExecutionBudget.createController(cpuQuotaNanos, quotaWindowNanos, GosuComputersConfig.maxThreads())
    var worker = new Thread(\ -> run(program, allocationLimitBytes, controller), "gosucomputers-runtime")
    worker.setDaemon(true)
    worker.start()
    return true
  }

  function status(): String { return state.get() }

  function output(): String {
    var consoleOutput = biosSession.output()
    return consoleOutput.isEmpty() ? result.get() : consoleOutput
  }

  function submitInput(line: String) {
    biosSession.submitLine(line)
  }

  function submitKey(action: int, keyCode: int, character: String) {
    biosSession.submitKey(keyCode, character, action != 4)
  }

  private function run(program: String, allocationLimitBytes: long, controller: ExecutionBudget.Controller) {
    BIOS.activate(biosSession)
    try {
      state.set("RUNNING")
      result.set(GosuOS.boot(program, allocationLimitBytes, controller))
      state.set("HALTED")
    } catch (e: Throwable) {
      var message = "GosuOS boot failed: ${e.getMessage()}"
      result.set(message)
      BIOS.Console.println(message)
      state.set("ERROR")
    } finally {
      BIOS.clearSession()
    }
  }
}
