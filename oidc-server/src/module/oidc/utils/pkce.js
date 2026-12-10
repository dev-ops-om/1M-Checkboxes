import crypto from 'node:crypto';


const toBase64Url = (buffer) =>
  buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

//code_verifier  = "the original random string"

export const verifyPKCE = (codeVerifier, storedCodeChallenge) => {
  const computedChallenge = toBase64Url(
    crypto.createHash('sha256').update(codeVerifier).digest()
  );
  return computedChallenge === storedCodeChallenge;
};