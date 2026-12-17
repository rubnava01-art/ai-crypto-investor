// Upsell tras herramienta libre (2026-12-17): la regla pura de
// cuándo se muestra la invitación. Nunca antes del resultado, nunca
// a quien ya tiene cuenta, nunca tras cerrarla.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { shouldShowUpsell } from "./upsell";

describe("shouldShowUpsell", () => {
  it("se muestra tras el resultado, sin cuenta y sin cerrar", () => {
    assert.equal(
      shouldShowUpsell({ ready: true, hasAccount: false, dismissed: false }),
      true,
    );
  });

  it("no se muestra antes de que la herramienta dé resultado", () => {
    assert.equal(
      shouldShowUpsell({ ready: false, hasAccount: false, dismissed: false }),
      false,
    );
  });

  it("no se muestra a quien ya tiene cuenta registrada", () => {
    assert.equal(
      shouldShowUpsell({ ready: true, hasAccount: true, dismissed: false }),
      false,
    );
  });

  it("no vuelve tras cerrarla en la sesión", () => {
    assert.equal(
      shouldShowUpsell({ ready: true, hasAccount: false, dismissed: true }),
      false,
    );
  });
});
