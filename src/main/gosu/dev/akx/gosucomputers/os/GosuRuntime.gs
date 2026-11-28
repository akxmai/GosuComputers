package dev.akx.gosucomputers.os

uses java.util.concurrent.atomic.AtomicReference

/** A small runtime boundary between the Minecraft computer block and Gosu execution. */
class GosuRuntime {
  private final var state = new AtomicReference<String>("OFF")
  private final var result = new AtomicReference<String>("Computer is off.")

  function start(program: String): boolean {
    if (!state.compareAndSet("OFF", "BOOTING")) {
      return false
    }
    result.set("GosuOS is booting.")

    var worker = new Thread(\ -> run(program), "gosucomputers-runtime")
    worker.setDaemon(true)
    worker.start()
    return true
  }

  function status(): String { return state.get() }

  function output(): String { return result.get() }

  private function run(program: String) {
    try {
      result.set(GosuOS.boot(program))
      state.set("HALTED")
    } catch (e: Throwable) {
      result.set("GosuOS boot failed: ${e.getMessage()}")
      state.set("ERROR")
    }
  }
}
