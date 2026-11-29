package dev.akx.gosucomputers.api

uses java.util.Locale
uses java.util.concurrent.atomic.AtomicBoolean
uses java.util.concurrent.LinkedBlockingQueue
uses java.util.concurrent.TimeUnit
uses java.util.concurrent.locks.ReentrantLock

/** Static firmware API exposed to a running GosuOS program. */
class BIOS {
  static final var VERSION = "0.1.0"
  private static var ACTIVE_SESSION = new InheritableThreadLocal<Session>()

  static function getVersion(): String { return VERSION }

  /** Creates the per-computer console context used by GosuRuntime. */
  static function createSession(): Session { return new Session() }

  /** Selects the computer context for the current runtime thread. */
  static function activate(session: Session) {
    if (session == null) {
      throw new IllegalArgumentException("session cannot be null")
    }
    ACTIVE_SESSION.set(session)
  }

  /** Closes and removes the current runtime context. */
  static function clearSession() {
    var session = ACTIVE_SESSION.get()
    if (session != null) {
      session.close()
    }
    ACTIVE_SESSION.remove()
  }

  private static function currentSession(): Session {
    var session = ACTIVE_SESSION.get()
    if (session == null || session.isClosed()) {
      throw new IllegalStateException("No active GosuComputers BIOS session")
    }
    return session
  }

  /** Console services available to programs as BIOS.Console.* */
  static class Console {
    private construct() {}

    static function printf(format: String) { print(format) }

    static function printf(format: String, arg: Object) {
      print(String.format(Locale.ROOT, format, new Object[] {arg}))
    }

    static function printf(format: String, arg1: Object, arg2: Object) {
      print(String.format(Locale.ROOT, format, new Object[] {arg1, arg2}))
    }

    static function printf(format: String, arg1: Object, arg2: Object, arg3: Object) {
      print(String.format(Locale.ROOT, format, new Object[] {arg1, arg2, arg3}))
    }

    static function printf(format: String, arguments: Object[]) {
      print(String.format(Locale.ROOT, format, arguments))
    }

    static function print(text: String) {
      currentSession().write(text)
    }

    static function println(text: String) {
      currentSession().write(text + "\n")
    }

    static function clear() {
      currentSession().clear()
    }

    /** Erases the last character, used by interactive OS input handlers. */
    static function backspace() {
      currentSession().backspace()
    }

    static function output(): String { return currentSession().output() }
  }

  /** Blocking line input from the keyboard connected to the open terminal. */
  static class Keyboard {
    private construct() {}

    /** Reads the next key event. Character input arrives as a pressed event with keyCode 0. */
    static function readKey(): KeyEvent { return currentSession().readKey() }

    /** Convenience line reader; programs that need interactive echo should use readKey(). */
    static function readLine(): String { return currentSession().readLine() }

    static class KeyEvent {
      private var _keyCode: int
      private var _character: String
      private var _pressed: boolean

      construct(keyCode: int, character: String, pressed: boolean) {
        _keyCode = keyCode
        _character = character == null ? "" : character
        _pressed = pressed
      }

      function keyCode(): int { return _keyCode }
      function character(): String { return _character }
      function pressed(): boolean { return _pressed }
    }
  }

  /** Runtime-only context; no BIOS object is injected into programs. */
  static class Session {
    private var _console = new StringBuffer()
    private var _closed = new AtomicBoolean(false)
    private var _lock = new ReentrantLock()
    private var _input = new LinkedBlockingQueue<Keyboard.KeyEvent>(256)
    private static final var MAX_OUTPUT_CHARS = 8192

    private construct() {}

    private function write(text: String) {
      _lock.lock()
      try {
        if (_closed.get()) {
          throw new IllegalStateException("GosuComputers BIOS session is closed")
        }
        _console.append(text)
        if (_console.length() > MAX_OUTPUT_CHARS) {
          _console.delete(0, _console.length() - MAX_OUTPUT_CHARS)
        }
      } finally {
        _lock.unlock()
      }
    }

    function output(): String {
      _lock.lock()
      try {
        return _console.toString()
      } finally {
        _lock.unlock()
      }
    }

    function submitLine(line: String) {
      if (!_closed.get()) {
        for (character in line.toCharArray()) {
          _input.offer(new Keyboard.KeyEvent(0, String.valueOf(character), true))
        }
        _input.offer(new Keyboard.KeyEvent(257, "", true))
      }
    }

    function submitKey(keyCode: int, character: String, pressed: boolean) {
      if (!_closed.get()) {
        _input.offer(new Keyboard.KeyEvent(keyCode, character, pressed))
      }
    }

    private function readKey(): Keyboard.KeyEvent {
      try {
        while (!_closed.get()) {
          var event = _input.poll(250, TimeUnit.MILLISECONDS)
          if (event != null) {
            return event
          }
        }
        throw new IllegalStateException("GosuComputers BIOS session is closed")
      } catch (e: InterruptedException) {
        Thread.currentThread().interrupt()
        throw new IllegalStateException("Keyboard input interrupted", e)
      }
    }

    private function readLine(): String {
      var line = new StringBuffer()
      while (true) {
        var event = readKey()
        if (!event.pressed()) {
          continue
        }
        if (!event.character().isEmpty()) {
          line.append(event.character())
        } else if (event.keyCode() == 259 && line.length() > 0) {
          line.deleteCharAt(line.length() - 1)
        } else if (event.keyCode() == 257 || event.keyCode() == 335) {
          return line.toString()
        }
      }
    }

    private function backspace() {
      _lock.lock()
      try {
        if (_console.length() > 0 && _console.charAt(_console.length() - 1) != '\n') {
          _console.deleteCharAt(_console.length() - 1)
        }
      } finally {
        _lock.unlock()
      }
    }

    private function clear() {
      _lock.lock()
      try {
        _console.setLength(0)
      } finally {
        _lock.unlock()
      }
    }

    private function close() {
      _lock.lock()
      try {
        _closed.set(true)
      } finally {
        _lock.unlock()
      }
    }

    private function isClosed(): boolean {
      return _closed.get()
    }
  }
}
