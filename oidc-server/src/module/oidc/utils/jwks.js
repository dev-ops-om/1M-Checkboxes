import jose from 'node-jose';
import { PUBLIC_KEY_PEM } from '../../../common/utils/jwt.utils.js';


export const buildJWKS = async () => {
  const key = await jose.JWK.asKey(PUBLIC_KEY_PEM, 'pem');
  return {
    keys: [
      {
        ...key.toJSON(), 
        kid: 'oidc-key-v1', 
        use: 'sig',        
        alg: 'RS256',
      },
    ],
  };
};