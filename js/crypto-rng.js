(function (global) {
  'use strict';

  const MAX_UINT32 = 0x100000000;

  function randomUint32() {
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      global.crypto.getRandomValues(buf);
      return buf[0];
    }
    throw new Error('crypto.getRandomValues no disponible en este entorno.');
  }

  /**
   * Entero uniforme en [0, maxExclusive) evitando sesgo de módulo.
   */
  function randomInt(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError('maxExclusive debe ser un entero positivo.');
    }
    const limit = MAX_UINT32 - (MAX_UINT32 % maxExclusive);
    let value = randomUint32();
    while (value >= limit) {
      value = randomUint32();
    }
    return value % maxExclusive;
  }

  /**
   * Baraja una copia del arreglo con Fisher-Yates criptográfico (no muta el original).
   */
  function shuffleCopy(items) {
    if (!Array.isArray(items)) {
      throw new TypeError('items debe ser un arreglo.');
    }
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  global.CryptoRng = Object.freeze({
    randomInt,
    shuffleCopy
  });
})(window);
