export function randomBytes(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return a}
export function createHash(){throw new Error("createHash not available in browser shim")}
export default {randomBytes,createHash};
export function pbkdf2Sync(){throw new Error("pbkdf2Sync not available in browser (mnemonic derivation unused)")}
