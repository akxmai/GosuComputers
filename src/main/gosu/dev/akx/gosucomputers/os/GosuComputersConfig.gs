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
  private static var CPU_QUOTA_MILLIS: long
  private static var CPU_QUOTA_WINDOW_MILLIS: long
  private static var ALLOCATION_LIMIT_MEGABYTES: long
  private static var MAX_THREADS: long
  private static var HDD_TIER1_CAPACITY_MEGABYTES: long = 2
  private static var HDD_TIER2_CAPACITY_MEGABYTES: long = 4
  private static var HDD_TIER3_CAPACITY_MEGABYTES: long = 16

  static function load() {
    var path = FabricLoader.getInstance().getConfigDir().resolve("gosucomputers.properties")
    var properties = new Properties()
    var configNeedsWrite = !Files.exists(path)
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
      ALLOCATION_LIMIT_MEGABYTES = readLong(properties, "allocation_budget_mb", 64, 0, 1024)
      var maxThreadsDefault: long = 128
      if (!properties.containsKey("max_threads") && properties.containsKey("max_worker_threads")) {
        maxThreadsDefault = readLong(properties, "max_worker_threads", 2, 1, 2147483646) + 1
      }
      MAX_THREADS = readLong(properties, "max_threads", maxThreadsDefault, 1, 2147483647)
      HDD_TIER1_CAPACITY_MEGABYTES = readLong(properties, "hdd_tier1_capacity_mb", 2, 1, 1048576)
      HDD_TIER2_CAPACITY_MEGABYTES = readLong(properties, "hdd_tier2_capacity_mb", 4, 1, 1048576)
      HDD_TIER3_CAPACITY_MEGABYTES = readLong(properties, "hdd_tier3_capacity_mb", 16, 1, 1048576)
      if (!properties.containsKey("max_threads")) {
        configNeedsWrite = true
      }
      if (!properties.containsKey("hdd_tier1_capacity_mb") ||
          !properties.containsKey("hdd_tier2_capacity_mb") ||
          !properties.containsKey("hdd_tier3_capacity_mb")) {
        configNeedsWrite = true
      }

      if (CPU_QUOTA_MILLIS > CPU_QUOTA_WINDOW_MILLIS) {
        LOGGER.warn("cpu_quota_ms exceeds cpu_window_ms; reducing the quota to fit the configured window")
        CPU_QUOTA_MILLIS = Math.min(5, CPU_QUOTA_WINDOW_MILLIS)
      }

      if (configNeedsWrite) {
        properties.setProperty("cpu_quota_ms", "${CPU_QUOTA_MILLIS}")
        properties.setProperty("cpu_window_ms", "${CPU_QUOTA_WINDOW_MILLIS}")
        properties.setProperty("allocation_budget_mb", "${ALLOCATION_LIMIT_MEGABYTES}")
        properties.setProperty("max_threads", "${MAX_THREADS}")
        properties.setProperty("hdd_tier1_capacity_mb", "${HDD_TIER1_CAPACITY_MEGABYTES}")
        properties.setProperty("hdd_tier2_capacity_mb", "${HDD_TIER2_CAPACITY_MEGABYTES}")
        properties.setProperty("hdd_tier3_capacity_mb", "${HDD_TIER3_CAPACITY_MEGABYTES}")
        var output: OutputStream = Files.newOutputStream(path)
        try {
        properties.store(output, "GosuComputers runtime budgets and component capacities")
        } finally {
          output.close()
        }
      }
    } catch (e: Exception) {
      LOGGER.error("Could not load GosuComputers runtime config; using defaults", e)
      CPU_QUOTA_MILLIS = 5
      CPU_QUOTA_WINDOW_MILLIS = 50
      ALLOCATION_LIMIT_MEGABYTES = 64
      MAX_THREADS = 128
      HDD_TIER1_CAPACITY_MEGABYTES = 2
      HDD_TIER2_CAPACITY_MEGABYTES = 4
      HDD_TIER3_CAPACITY_MEGABYTES = 16
    }
  }

  static function cpuQuotaNanos(): long { return CPU_QUOTA_MILLIS * 1000000 }

  static function cpuQuotaWindowNanos(): long {
    return CPU_QUOTA_MILLIS == 0 ? 0 : CPU_QUOTA_WINDOW_MILLIS * 1000000
  }

  static function allocationLimitBytes(): long { return ALLOCATION_LIMIT_MEGABYTES * 1024 * 1024 }

  static function maxThreads(): int { return MAX_THREADS as int }

  static function hardDriveCapacityBytes(tier: int): long {
    var megabytes = tier == 1 ? HDD_TIER1_CAPACITY_MEGABYTES :
        tier == 2 ? HDD_TIER2_CAPACITY_MEGABYTES : tier == 3 ? HDD_TIER3_CAPACITY_MEGABYTES : 0
    return megabytes * 1024 * 1024
  }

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
