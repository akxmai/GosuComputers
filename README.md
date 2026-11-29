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

The mod itself and its game-facing logic are written in Gosu. Right-click a computer with an empty hand to open its case screen. The screen shows two GPU bays, two RAM bays, one hard-drive bay, one CPU bay, and one EEPROM bay; click a component in your hotbar to install it, or click an installed component to eject it. The buttons toggle computer power or eject all components. Using a component item directly on the computer also installs it. A computer needs an EEPROM, CPU, and at least one RAM module to boot. Place a display next to the computer and a keyboard next to either the display or computer, then right-click the display to open its terminal. Clicking the connected keyboard also opens that display's terminal. Gosu programs can create ordinary Java `Thread` instances with Gosu lambdas.

The OS kernel calls static BIOS services, for example `BIOS.Console.printf("%s\n", message)`. The console supports `print(text)`, `println(text)`, `printf(format, ...)`, `clear()`, `backspace()`, and `output()`. `BIOS.Keyboard.readKey()` blocks until the next keyboard event; each event reports its key code, character text, and whether the key was pressed. The starter OS handles these events and echoes characters to the display as they arrive. `BIOS.Keyboard.readLine()` is available as a convenience for programs that do not need per-key handling. `BIOS.System` reports the installed CPU tier, RAM capacity, and EEPROM capacity. `BIOS.Storage` provides persistent `readFile`, `writeFile`, `deleteFile`, `listFiles`, `capacityBytes`, and `usedBytes` methods; files are limited by the installed hard drive. The console buffer is rendered on the display block and in its terminal overlay instead of Minecraft chat. Each computer has a separate, thread-safe console and bounded input queue; the active session is inherited by Gosu-created child threads. All mod code, including the BIOS API, is written in Gosu; no BIOS object is injected into the program.

An installed GPU enables `BIOS.Graphics`: `width()`, `height()`, `depth()`, `colorCount()`, `clear(rgb)`, `setPixel(x, y, rgb)`, and `fillRect(x, y, width, height, rgb)`. Tier 1 provides 32×18 monochrome pixels, tier 2 provides 64×36 with 16 colors, and tier 3 provides 128×72 with 256 colors. The framebuffer uses the installed GPU's fixed resolution and color depth, so its logical size grows with the GPU tier. Calling a graphics draw method switches the display from console mode to pixel mode; `disable()` switches back. The display samples framebuffer changes once per game tick (up to 20 refreshes per second at the normal tickrate).

The initial EEPROM program prints the GosuOS and BIOS versions, then runs a small echo loop. Open the computer case screen and toggle power to start or stop it, then right-click its display to open the terminal and type with the connected keyboard. Terminal networking validates the nearby computer/display/keyboard arrangement and limits submitted lines and synchronized output size.

## Runtime limits

The Gosu fork inserts execution checkpoints at generated Gosu method entries and loop bodies. The mod applies a renewable CPU quota and an approximate cumulative allocation budget while executing the EEPROM program. Settings are created in `config/gosucomputers.properties`: `cpu_quota_ms` is the tier 1 CPU quota per `cpu_window_ms` for the main program and all children combined; CPU tiers 1, 2, and 3 multiply that quota by 1, 2, and 4, capped at the window. `allocation_budget_mb` caps the installed RAM capacity (default 64 MB); tier 1, 2, and 3 memory modules provide 8, 16, and 32 MB each, up to two modules. The allocation ceiling is still applied per budgeted execution thread, not as retained-heap accounting. `max_threads` limits total computer threads, including the main program (default 128). When a Gosu-created `Thread(Runnable)` is started, the compiler routes `Thread.start()` through the active computer controller. If the limit is reached, the caller receives `gw.lang.reflect.gs.ThreadLimitExceededException` synchronously, and can catch that specific exception. Each child thread has its own allocation meter and charges CPU time to the same computer-wide quota. When the main program exits, child threads are interrupted and will throw at their next Gosu checkpoint. There is no lifetime CPU limit, so a cooperative Gosu OS can keep running across quota windows. Allocation is not retained-heap accounting and a single large allocation can still exhaust the process heap. Java methods and other uninstrumented code can run between checkpoints. These are resource guardrails, not a sandbox or hard memory cap.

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

OpenComputers separates the machine lifecycle from its Lua architecture. GosuComputers follows that split: the block entity owns persistent machine state and component inventory, while a runtime/architecture layer executes the EEPROM program and BIOS APIs expose installed devices.

The computer case, display-face, keyboard, and component icons use OpenComputers' CC0 assets. HDD capacities default to 2, 4, and 16 MiB for tiers 1–3 and can be changed with `hdd_tier1_capacity_mb`, `hdd_tier2_capacity_mb`, and `hdd_tier3_capacity_mb` in `config/gosucomputers.properties`. Item definitions reuse the original component icons; see `src/main/resources/OPENCOMPUTERS-ASSET-NOTICE.txt` for texture provenance.
