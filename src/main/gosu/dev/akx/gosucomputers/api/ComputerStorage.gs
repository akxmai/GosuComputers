package dev.akx.gosucomputers.api

uses java.nio.charset.StandardCharsets
uses java.util.ArrayList
uses java.util.Collections
uses java.util.HashMap
uses java.util.Map
uses java.util.concurrent.locks.ReentrantLock

/** Small persistent file store whose usable byte capacity comes from installed hard drives. */
class ComputerStorage {
  private var _files: Map<String, String> = new HashMap<String, String>()
  private var _capacityBytes: long = 0
  private var _lock = new ReentrantLock()
  private var _changed: Runnable

  construct(changed: Runnable) {
    _changed = changed
  }

  function setCapacityBytes(value: long) {
    _lock.lock()
    try {
      _capacityBytes = Math.max(0L, value)
    } finally {
      _lock.unlock()
    }
  }

  function capacityBytes(): long {
    _lock.lock()
    try {
      return _capacityBytes
    } finally {
      _lock.unlock()
    }
  }

  function usedBytes(): long {
    _lock.lock()
    try {
      return usedBytesLocked()
    } finally {
      _lock.unlock()
    }
  }

  function readFile(path: String): String {
    var normalized = normalize(path)
    if (normalized == null) { return null }
    _lock.lock()
    try {
      return _files.get(normalized)
    } finally {
      _lock.unlock()
    }
  }

  function writeFile(path: String, contents: String): boolean {
    var normalized = normalize(path)
    if (normalized == null || contents == null) { return false }
    var changed = false
    _lock.lock()
    try {
      var old = _files.get(normalized)
      var oldBytes = old == null ? 0L : fileBytes(normalized, old)
      var nextUsed = usedBytesLocked() - oldBytes + fileBytes(normalized, contents)
      if (_capacityBytes <= 0 || nextUsed > _capacityBytes) { return false }
      _files.put(normalized, contents)
      changed = true
    } finally {
      _lock.unlock()
    }
    if (changed && _changed != null) { _changed.run() }
    return changed
  }

  function deleteFile(path: String): boolean {
    var normalized = normalize(path)
    if (normalized == null) { return false }
    var removed = false
    _lock.lock()
    try {
      removed = _files.remove(normalized) != null
    } finally {
      _lock.unlock()
    }
    if (removed && _changed != null) { _changed.run() }
    return removed
  }

  function listFiles(): java.util.List<String> {
    _lock.lock()
    try {
      var paths = new ArrayList<String>(_files.keySet())
      Collections.sort(paths)
      return paths
    } finally {
      _lock.unlock()
    }
  }

  function entries(): Map<String, String> {
    _lock.lock()
    try {
      return new HashMap<String, String>(_files)
    } finally {
      _lock.unlock()
    }
  }

  function load(entries: Map<String, String>) {
    _lock.lock()
    try {
      _files.clear()
      if (entries != null) {
        for (entry in entries.entrySet()) {
          var path = normalize(entry.getKey())
          if (path != null && entry.getValue() != null) { _files.put(path, entry.getValue()) }
        }
      }
    } finally {
      _lock.unlock()
    }
  }

  private function usedBytesLocked(): long {
    var bytes: long = 0
    for (entry in _files.entrySet()) {
      bytes += fileBytes(entry.getKey(), entry.getValue())
    }
    return bytes
  }

  private function fileBytes(path: String, contents: String): long {
    return path.getBytes(StandardCharsets.UTF_8).length + contents.getBytes(StandardCharsets.UTF_8).length + 512L
  }

  private function normalize(path: String): String {
    if (path == null || path.isEmpty() || path.length() > 256 || path.indexOf('\u0000') >= 0) { return null }
    var parts = path.replace('\\', '/').split('/')
    var normalized = new StringBuilder()
    for (part in parts) {
      if (part.isEmpty() || part == ".") { continue }
      if (part == "..") { return null }
      if (normalized.length() > 0) { normalized.append('/') }
      normalized.append(part)
    }
    return normalized.length() == 0 ? null : normalized.toString()
  }
}
