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
  static function createSession(): Session { return new Session(0, null, 0, 0L) }

  static function createSession(gpuTier: int): Session { return new Session(gpuTier, null, 0, 0L) }

  static function createSession(gpuTier: int, storage: ComputerStorage, cpuTier: int, memoryBytes: long): Session {
    return new Session(gpuTier, storage, cpuTier, memoryBytes)
  }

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

  /** Closes a session from the server thread, for example when components are ejected. */
  static function closeSession(session: Session) {
    if (session != null) { session.close() }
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

  /** Pixel graphics services backed by the installed GPU's tier-limited framebuffer. */
  static class Graphics {
    private construct() {}

    static function available(): boolean { return currentSession().graphics().isAvailable() }
    static function width(): int { return currentSession().graphics().width() }
    static function height(): int { return currentSession().graphics().height() }
    static function depth(): int { return currentSession().graphics().depth() }
    static function colorCount(): int { return currentSession().graphics().colorCount() }
    static function capacityBytes(): long { return currentSession().graphics().capacityBytes() }
    static function enable(): boolean { return currentSession().graphics().enable() }
    static function disable() { currentSession().graphics().disable() }
    static function clear(rgb: int) { currentSession().graphics().clear(rgb) }
    static function setPixel(x: int, y: int, rgb: int): boolean {
      return currentSession().graphics().setPixel(x, y, rgb)
    }
    static function fillRect(x: int, y: int, width: int, height: int, rgb: int): boolean {
      return currentSession().graphics().fillRect(x, y, width, height, rgb)
    }
  }

  static class Storage {
    private construct() {}

    static function capacityBytes(): long {
      var storage = currentSession().storage()
      return storage == null ? 0L : storage.capacityBytes()
    }
    static function available(): boolean { return capacityBytes() > 0 }
    static function usedBytes(): long {
      var storage = currentSession().storage()
      return storage == null ? 0L : storage.usedBytes()
    }
    static function readFile(path: String): String {
      var storage = currentSession().storage()
      return storage == null ? null : storage.readFile(path)
    }
    static function writeFile(path: String, contents: String): boolean {
      var storage = currentSession().storage()
      return storage != null && storage.writeFile(path, contents)
    }
    static function deleteFile(path: String): boolean {
      var storage = currentSession().storage()
      return storage != null && storage.deleteFile(path)
    }
    static function listFiles(): java.util.List<String> {
      var storage = currentSession().storage()
      return storage == null ? java.util.Collections.emptyList<String>() : storage.listFiles()
    }
  }

  static class System {
    private construct() {}

    static function cpuTier(): int { return currentSession().cpuTier() }
    static function memoryBytes(): long { return currentSession().memoryBytes() }
    static function eepromBytes(): long { return 4096L }
  }

  /** Runtime-only context; no BIOS object is injected into programs. */
  static class Session {
    private var _console = new StringBuffer()
    private var _closed = new AtomicBoolean(false)
    private var _lock = new ReentrantLock()
    private var _input = new LinkedBlockingQueue<Keyboard.KeyEvent>(256)
    private var _graphics: GraphicsBuffer
    private var _storage: ComputerStorage
    private var _cpuTier: int
    private var _memoryBytes: long
    private static final var MAX_OUTPUT_CHARS = 8192

    private construct(gpuTier: int, storage: ComputerStorage, cpuTier: int, memoryBytes: long) {
      _graphics = new GraphicsBuffer(gpuTier)
      _storage = storage
      _cpuTier = cpuTier
      _memoryBytes = memoryBytes
    }

    function graphics(): GraphicsBuffer { return _graphics }
    function storage(): ComputerStorage { return _storage }
    function cpuTier(): int { return _cpuTier }
    function memoryBytes(): long { return _memoryBytes }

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
