const MAX_SKUS = 5;

const SKU = /^[A-Za-z0-9._-]{1,64}$/;

export class CopilotEmbeddedProductHelper {
  /**
   * Reads the SKUs of a comma-separated list, e.g., the `skus` query parameter of the Copilot Embedded page.
   * Values that are no valid SKU are dropped, so no other text reaches a message in the name of the user.
   *
   * @param skus  The comma-separated SKUs.
   * @returns     The first valid SKUs, each once.
   */
  // UC-002 BR-002: At most 5 SKUs of letters, digits, '.', '_', '-', up to 64 characters (OQ-036).
  static parseSkus(skus: string): string[] {
    const valid = (skus ?? '')
      .split(',')
      .map(sku => sku.trim())
      .filter(sku => SKU.test(sku));
    return [...new Set(valid)].slice(0, MAX_SKUS);
  }
}
