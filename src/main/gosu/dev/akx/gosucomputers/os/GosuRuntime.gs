package dev.akx.gosucomputers.os

uses dev.akx.gosucomputers.api.BIOS
uses dev.akx.gosucomputers.api.ComputerStorage
uses java.util.concurrent.atomic.AtomicReference
uses gw.lang.reflect.gs.ExecutionBudget

/** A small runtime boundary between the Minecraft computer block and Gosu execution. */
class GosuRuntime {
  private final var state = new AtomicReference<String>("OFF")
  private final var result = new AtomicReference<String>("Computer is off.")
  private var biosSession: BIOS.Session
  private var worker: Thread

  function start(program: String, allocationLimitBytes: long, cpuQuotaNanos: long, quotaWindowNanos: long,
      gpuTier: int, storage: ComputerStorage, cpuTier: int, memoryBytes: long): boolean {
    var reserved = false
    while (!reserved) {
      var current = state.get()
      if (current != "OFF" && current != "HALTED" && current != "ERROR") {
        return false
      }
      reserved = state.compareAndSet(current, "BOOTING")
    }
    biosSession = BIOS.createSession(gpuTier, storage, cpuTier, memoryBytes)
    result.set("GosuOS is booting.")

    var controller = ExecutionBudget.createController(cpuQuotaNanos, quotaWindowNanos, GosuComputersConfig.maxThreads())
    worker = new Thread(\ -> run(program, allocationLimitBytes, controller), "gosucomputers-runtime")
    worker.setDaemon(true)
    worker.start()
    return true
  }

  function stop() {
    var current = worker
    if (current != null && current.isAlive()) {
      state.set("STOPPING")
      BIOS.closeSession(biosSession)
      current.interrupt()
    } else {
      state.set("OFF")
      result.set("Computer is off.")
    }
  }

  function status(): String { return state.get() }

  function output(): String {
    if (biosSession == null) { return result.get() }
    var consoleOutput = biosSession.output()
    return consoleOutput.isEmpty() ? result.get() : consoleOutput
  }

  function submitInput(line: String) {
    if (biosSession != null) { biosSession.submitLine(line) }
  }

  function submitKey(action: int, keyCode: int, character: String) {
    if (biosSession != null) { biosSession.submitKey(keyCode, character, action != 4) }
  }

  function frame(): int[] { return biosSession == null ? new int[0] : biosSession.graphics().snapshot() }
  function frameRevision(): long { return biosSession == null ? 0L : biosSession.graphics().revision() }
  function graphicsWidth(): int { return biosSession == null ? 0 : biosSession.graphics().width() }
  function graphicsHeight(): int { return biosSession == null ? 0 : biosSession.graphics().height() }
  function graphicsDepth(): int { return biosSession == null ? 0 : biosSession.graphics().depth() }
  function graphicsActive(): boolean { return biosSession != null && biosSession.graphics().isActive() }

  private function run(program: String, allocationLimitBytes: long, controller: ExecutionBudget.Controller) {
    BIOS.activate(biosSession)
    try {
      state.set("RUNNING")
      result.set(GosuOS.boot(program, allocationLimitBytes, controller))
      state.set("HALTED")
    } catch (e: Throwable) {
      if (state.get() != "STOPPING") {
        var message = "GosuOS boot failed: ${e.getMessage()}"
        result.set(message)
        BIOS.Console.println(message)
        state.set("ERROR")
      }
    } finally {
      BIOS.clearSession()
      if (state.compareAndSet("STOPPING", "OFF")) {
        result.set("Computer is off.")
      }
    }
  }
}
