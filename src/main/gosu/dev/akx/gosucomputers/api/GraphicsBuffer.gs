package dev.akx.gosucomputers.api

uses java.util.Arrays
uses java.util.concurrent.locks.ReentrantLock

/** Tier-limited, RGB framebuffer. Its logical capacity follows the GPU's color depth. */
class GraphicsBuffer {
  private var _tier: int
  private var _width: int
  private var _height: int
  private var _depth: int
  private var _pixels: int[]
  private var _active = false
  private var _revision: long = 0
  private var _lock = new ReentrantLock()

  construct(tier: int) {
    _tier = tier
    _width = tier == 1 ? 32 : tier == 2 ? 64 : tier == 3 ? 128 : 0
    _height = tier == 1 ? 18 : tier == 2 ? 36 : tier == 3 ? 72 : 0
    _depth = tier == 1 ? 1 : tier == 2 ? 4 : tier == 3 ? 8 : 0
    _pixels = new int[_width * _height]
  }

  function width(): int { return _width }
  function height(): int { return _height }
  function depth(): int { return _depth }
  function colorCount(): int { return _depth == 0 ? 0 : 1 << _depth }
  function capacityBytes(): long { return (_width as long) * _height * _depth / 8 }
  function isAvailable(): boolean { return _tier > 0 }
  function isActive(): boolean {
    _lock.lock()
    try {
      return _active
    } finally {
      _lock.unlock()
    }
  }

  function revision(): long {
    _lock.lock()
    try {
      return _revision
    } finally {
      _lock.unlock()
    }
  }

  function enable(): boolean {
    if (!isAvailable()) { return false }
    _lock.lock()
    try {
      if (!_active) {
        _active = true
        _revision++
      }
      return true
    } finally {
      _lock.unlock()
    }
  }

  function disable() {
    _lock.lock()
    try {
      if (_active) {
        _active = false
        _revision++
      }
    } finally {
      _lock.unlock()
    }
  }

  function clear(color: int) {
    if (!isAvailable()) { return }
    _lock.lock()
    try {
      Arrays.fill(_pixels, quantize(color))
      _active = true
      _revision++
    } finally {
      _lock.unlock()
    }
  }

  function setPixel(x: int, y: int, color: int): boolean {
    if (!isAvailable() || x < 0 || y < 0 || x >= _width || y >= _height) { return false }
    _lock.lock()
    try {
      _pixels[y * _width + x] = quantize(color)
      _active = true
      _revision++
      return true
    } finally {
      _lock.unlock()
    }
  }

  function fillRect(x: int, y: int, width: int, height: int, color: int): boolean {
    if (!isAvailable() || width <= 0 || height <= 0) { return false }
    var left = Math.max(0, x)
    var top = Math.max(0, y)
    var right = Math.min(_width, x + width)
    var bottom = Math.min(_height, y + height)
    if (left >= right || top >= bottom) { return false }
    var quantized = quantize(color)
    _lock.lock()
    try {
      for (row in top..(bottom - 1)) {
        Arrays.fill(_pixels, row * _width + left, row * _width + right, quantized)
      }
      _active = true
      _revision++
      return true
    } finally {
      _lock.unlock()
    }
  }

  function snapshot(): int[] {
    _lock.lock()
    try {
      return Arrays.copyOf(_pixels, _pixels.length)
    } finally {
      _lock.unlock()
    }
  }

  private function quantize(rgb: int): int {
    var red = (rgb >> 16) & 255
    var green = (rgb >> 8) & 255
    var blue = rgb & 255
    if (_depth == 1) {
      var luminance = (red * 299 + green * 587 + blue * 114) / 1000
      return luminance >= 128 ? 0xFFFFFF : 0
    }
    if (_depth == 4) {
      var bright = Math.max(red, Math.max(green, blue)) >= 192
      var rBit = red >= 128
      var gBit = green >= 128
      var bBit = blue >= 128
      var outRed = rBit ? (bright ? 255 : 170) : 0
      var outGreen = gBit ? (bright ? 255 : 170) : 0
      var outBlue = bBit ? (bright ? 255 : 170) : 0
      return (outRed << 16) | (outGreen << 8) | outBlue
    }
    var r3 = Math.round(red * 7.0 / 255.0) as int
    var g3 = Math.round(green * 7.0 / 255.0) as int
    var b2 = Math.round(blue * 3.0 / 255.0) as int
    var expandedRed = r3 * 255 / 7
    var expandedGreen = g3 * 255 / 7
    var expandedBlue = b2 * 255 / 3
    return (expandedRed << 16) | (expandedGreen << 8) | expandedBlue
  }
}
