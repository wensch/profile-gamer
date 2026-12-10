import { getApps, initializeApp, type FirebaseOptions } from "firebase/app";

/**
 * Opcional. Só importe `@app/core/firebase` nos apps que realmente usam
 * Firebase (assim ele não entra no bundle dos outros).
 */
export function createFirebaseApp(cfg: FirebaseOptions) {
  return getApps()[0] ?? initializeApp(cfg);
}
