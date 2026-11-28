package dev.akx.gosucomputers.os

uses net.fabricmc.loader.api.FabricLoader
uses java.io.InputStream
uses java.io.OutputStream
uses java.nio.file.Files
uses java.nio.file.Path
uses java.util.Properties
uses org.slf4j.LoggerFactory

class GosuComputersConfig {
  private static final var LOGGER = LoggerFactory.getLogger("gosucomputers")
  private static var CPU_QUOTA_MILLIS: long = 5
  private static var CPU_QUOTA_WINDOW_MILLIS: long = 50
  private static var ALLOCATION_LIMIT_MEGABYTES: long = 16

  static function load() {
    var path = FabricLoader.getInstance().getConfigDir().resolve("gosucomputers.properties")
    var properties = new Properties()
    try {
      if (Files.exists(path)) {
        var input: InputStream = Files.newInputStream(path)
        try {
          properties.load(input)
        } finally {
          input.close()
        }
      } else {
        Files.createDirectories(path.getParent())
      }

      CPU_QUOTA_MILLIS = readLong(properties, "cpu_quota_ms", 5, 0, 1000)
      CPU_QUOTA_WINDOW_MILLIS = readLong(properties, "cpu_window_ms", 50, 1, 10000)
      ALLOCATION_LIMIT_MEGABYTES = readLong(properties, "allocation_budget_mb", 16, 0, 1024)

      if (CPU_QUOTA_MILLIS > CPU_QUOTA_WINDOW_MILLIS) {
        LOGGER.warn("cpu_quota_ms exceeds cpu_window_ms; reducing the quota to fit the configured window")
        CPU_QUOTA_MILLIS = Math.min(5, CPU_QUOTA_WINDOW_MILLIS)
      }

      if (!Files.exists(path)) {
        properties.setProperty("cpu_quota_ms", "${CPU_QUOTA_MILLIS}")
        properties.setProperty("cpu_window_ms", "${CPU_QUOTA_WINDOW_MILLIS}")
        properties.setProperty("allocation_budget_mb", "${ALLOCATION_LIMIT_MEGABYTES}")
        var output: OutputStream = Files.newOutputStream(path)
        try {
          properties.store(output, "GosuComputers per-computer runtime budgets")
        } finally {
          output.close()
        }
      }
    } catch (e: Exception) {
      LOGGER.error("Could not load GosuComputers runtime config; using defaults", e)
      CPU_QUOTA_MILLIS = 5
      CPU_QUOTA_WINDOW_MILLIS = 50
      ALLOCATION_LIMIT_MEGABYTES = 16
    }
  }

  static function cpuQuotaNanos(): long { return CPU_QUOTA_MILLIS * 1000000 }

  static function cpuQuotaWindowNanos(): long {
    return CPU_QUOTA_MILLIS == 0 ? 0 : CPU_QUOTA_WINDOW_MILLIS * 1000000
  }

  static function allocationLimitBytes(): long { return ALLOCATION_LIMIT_MEGABYTES * 1024 * 1024 }

  private static function readLong(properties: Properties, key: String, defaultValue: long, minimum: long, maximum: long): long {
    try {
      var parsed = Long.parseLong(properties.getProperty(key, "${defaultValue}"))
      if (parsed < minimum || parsed > maximum) {
        LOGGER.warn("Invalid {} value in gosucomputers.properties; using {}", key, defaultValue)
        return defaultValue
      }
      return parsed
    } catch (e: Exception) {
      LOGGER.warn("Invalid {} value in gosucomputers.properties; using {}", key, defaultValue)
      return defaultValue
    }
  }
}
