# Gosu Computers

Attempt on recreation of [legendary OpenComputers mod](https://github.com/MightyPirates/OpenComputers), but with [Gosu language](https://gosu-lang.github.io/) as a runtime for computers and targeting modern verions of Minecraft with Fabric modloader

## Requirements

- JDK 25 (Minecraft 26.1+ and the current Fabric Loom plugin require it)
- Git
- Custom [Gosu runtime](https://github.com/akxmai/gosu-lang-java-25) updated to work with Java 25 and resource controls

On macOS, select JDK 25 before running Gradle:

```sh
export JAVA_HOME="$(brew --prefix openjdk@25)/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
```

In IntelliJ, set the Gradle JVM to JDK 25 as well.

## Install the local Gosu fork

From the Gosu repository:

```sh
cd ../gosu-lang
JAVA_HOME="$(brew --prefix openjdk@25)/libexec/openjdk.jdk/Contents/Home" mvn -Dmaven.test.skip=true install
```

This installs the current `1.18.15-SNAPSHOT` artifacts to Maven Local. The mod project resolves that local snapshot through `mavenLocal()`.

## Build and launch

From this directory, with JDK 25 selected:

```sh
./gradlew build
./gradlew runClient
```

On startup, the mod enables Gosu's single-serving classloader mode, initializes Gosu, and evaluates `return 6 * 7`. A successful embedding smoke test logs `Gosu runtime smoke test returned 42`.

## Runtime security warning

> **USER CODE MAY BE MALICIOUS AND STEAL YOUR DATA. BE CAREFUL.**

The initial design does not sandbox user programs. They may be able to access arbitrary JVM classes and the same files, network, and other resources available to Minecraft. Treat programs as fully untrusted and only run code from sources you trust. The warning is also logged by the mod on startup.

The mod itself and its game-facing logic are written in Gosu. A computer stores one EEPROM item; right-clicking a computer with an installed EEPROM starts its GosuOS boot program. The program runs on a daemon worker thread. Place a display next to the computer and a keyboard next to either the display or computer, then right-click the display to open its terminal. Clicking the connected keyboard also opens that display's terminal. Gosu programs can create ordinary Java `Thread` instances with Gosu lambdas.

The OS kernel calls static BIOS services, for example `BIOS.Console.printf("%s\n", message)`. The console supports `print(text)`, `println(text)`, `printf(format, ...)`, `clear()`, `backspace()`, and `output()`. `BIOS.Keyboard.readKey()` blocks until the next keyboard event; each event reports its key code, character text, and whether the key was pressed. The starter OS handles these events and echoes characters to the display as they arrive. `BIOS.Keyboard.readLine()` is available as a convenience for programs that do not need per-key handling. The console buffer is rendered on the display block and in its terminal overlay instead of Minecraft chat. Each computer has a separate, thread-safe console and bounded input queue; the active session is inherited by Gosu-created child threads. The display currently uses a text console; the framebuffer and pixel graphics API will grow from this base. `BIOS.getVersion()` returns the firmware API version. All mod code, including the BIOS API, is written in Gosu; no BIOS object is injected into the program.

The initial EEPROM program prints the GosuOS and BIOS versions, then runs a small echo loop. Right-click the computer to start it, then right-click its display to open the terminal and type lines with the connected keyboard. Terminal networking validates the nearby computer/display/keyboard arrangement and limits submitted lines and synchronized output size.

## Runtime limits

The Gosu fork inserts execution checkpoints at generated Gosu method entries and loop bodies. The mod applies a renewable CPU quota and an approximate cumulative allocation budget while executing the EEPROM program. Settings are created in `config/gosucomputers.properties`: `cpu_quota_ms` is total CPU time allowed per `cpu_window_ms` for the main program and all children combined; `allocation_budget_mb` is the cumulative allocation ceiling for each budgeted execution thread; and `max_threads` limits total computer threads, including the main program (default 128). When a Gosu-created `Thread(Runnable)` is started, the compiler routes `Thread.start()` through the active computer controller. If the limit is reached, the caller receives `gw.lang.reflect.gs.ThreadLimitExceededException` synchronously, and can catch that specific exception. Each child thread gets its own allocation meter and charges CPU time to the same computer-wide quota. When the main program exits, child threads are interrupted and will throw at their next Gosu checkpoint. There is no lifetime CPU limit, so a cooperative Gosu OS can keep running across quota windows. The CPU quota is currently a configured baseline; installed CPU components will determine a computer's effective quota when the component system is added. Allocation is not retained-heap accounting and a single large allocation can still exhaust the process heap. Java methods and other uninstrumented code can run between checkpoints. These are resource guardrails, not a sandbox or hard memory cap.

Example EEPROM program:

```gosu
var worker = new Thread(\ -> doWork())
try {
  worker.start()
} catch (e: gw.lang.reflect.gs.ThreadLimitExceededException) {
  return "Could not start worker: ${e.getMessage()}"
}
worker.join()
return "Worker finished"
```

`new Thread(Runnable)` receives a compiler-inserted budget wrapper, while `start()` synchronously reserves a thread slot. The limit exception is only used for the configured limit; ordinary Java errors such as starting the same thread twice retain their usual exception type. When the root program returns or fails, child threads are interrupted. They stop at their next budget checkpoint and cannot suppress the exit by catching the resulting budget exception because the violation remains recorded in their thread budget.

This hook covers direct `Thread` construction with a `Runnable` from budgeted Gosu code. Custom `Thread` subclasses and Java executor services are outside this initial implementation. The root program waits for a child with `join()` in the example; otherwise child threads are stopped when the root exits.

OpenComputers separates the machine lifecycle from its Lua architecture. GosuComputers will follow that split: the block entity owns persistent machine state and the EEPROM, while a runtime/architecture layer executes the boot program. CPU, memory, and full display graphics APIs will be added as separate pieces after this minimal boot path.

The computer case, display-face, and keyboard textures are adapted from OpenComputers' CC0 assets. Item definitions reuse the same block models as placed blocks; see `src/main/resources/OPENCOMPUTERS-ASSET-NOTICE.txt` for texture provenance.
