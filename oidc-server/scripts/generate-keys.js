import { generateKeyPairSync } from 'node:crypto';
import { writeFileSync, mkdirSync } from 'node:fs';


mkdirSync('./cert', { recursive: true });


console.log('Generating 2048-bit RSA key pair...');
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  // Public key format: SPKI (SubjectPublicKeyInfo) — the standard
  publicKeyEncoding:  { type: 'spki',  format: 'pem' },
  // Private key format: PKCS8 — what 'jose' library expects
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
writeFileSync('./cert/private.pem', privateKey);
writeFileSync('./cert/public.pem',  publicKey);
console.log('Done!');
console.log('cert/private.pem → NEVER commit this. Keep it secret.');
console.log('cert/public.pem  → Safe to share. Exposed via /well-known/jwks.json');