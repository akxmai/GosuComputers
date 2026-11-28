# Gosu Computers

Attempt on recreation of [legendary OpenComputers mod](https://github.com/MightyPirates/OpenComputers), but with [Gosu language](https://gosu-lang.github.io/) as a runtime for computers and targeting modern verions of Minecraft with Fabric modloader

## Requirements

- JDK 25 (Minecraft 26.1+ and the current Fabric Loom plugin require it)
- Git
- The sibling [Gosu fork](https://github.com/akxmai/gosu-lang-java-25) updated to work with Java 25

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

The mod itself and its game-facing logic are written in Gosu. A computer stores one EEPROM item; right-clicking a computer with an installed EEPROM starts its GosuOS boot program. The program runs on a daemon worker thread, and further right-clicks report its state and last output. The current EEPROM runs a small fixed boot program. Display and keyboard blocks are registered but are not connected to the runtime yet.

## Runtime limits

The current worker thread keeps Gosu execution off Minecraft's server thread, but it does not impose a CPU time or memory limit. A loop can keep its thread busy, and allocations draw from the Minecraft process's shared JVM heap. Thread interruption is not a reliable way to stop arbitrary Gosu code. The current fixed boot program is finite; allowing editable or otherwise user supplied EEPROM programs must wait for a deliberate resource-control design. A strict per-computer memory boundary likely requires a separate process; same-process CPU limits would need Gosu bytecode instrumentation or a cooperative execution model, plus limits on calls into game APIs. None of those protections exist yet.

OpenComputers separates the machine lifecycle from its Lua architecture. GosuComputers will follow that split: the block entity owns persistent machine state and the EEPROM, while a runtime/architecture layer executes the boot program. CPU, memory, component APIs, display I/O, and keyboard I/O will be added as separate pieces after this minimal boot path.

The computer case, display-face, and keyboard textures are adapted from OpenComputers' CC0 assets. Item definitions reuse the same block models as placed blocks; see `src/main/resources/OPENCOMPUTERS-ASSET-NOTICE.txt` for texture provenance.
