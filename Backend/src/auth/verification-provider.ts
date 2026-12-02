import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

interface CodeProvider {
  name: string;
  issue(
    challenge: string,
    phone?: string,
    captcha?: string,
  ): Promise<{ handle: string; demoCode?: string }>;
  confirm(challenge: string, handle: string, code: string): Promise<boolean>;
}

function demoDigest(challenge: string, code: string) {
  return createHmac('sha256', process.env.JWT_SECRET!)
    .update('account-verification:' + challenge + ':' + code)
    .digest();
}

const demo: CodeProvider = {
  name: 'local-demo',
  async issue(challenge) {
    const demoCode = randomInt(1000000).toString().padStart(6, '0');
    return {
      demoCode,
      handle: demoDigest(challenge, demoCode).toString('hex'),
    };
  },
  async confirm(challenge, handle, code) {
    const stored = Buffer.from(handle, 'hex');
    const expected = demoDigest(challenge, code);
    return (
      stored.length === expected.length && timingSafeEqual(stored, expected)
    );
  },
};

async function googleRequest(method: string, body: Record<string, string>) {
  const key = process.env.GOOGLE_IDENTITY_API_KEY;
  if (!key)
    throw new ServiceUnavailableException(
      'Falta configurar la verificación por SMS.',
    );
  let response: Response;
  try {
    response = await fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:' +
        method +
        '?key=' +
        encodeURIComponent(key),
      {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
        headers: {
          'Content-Type': 'application/json',
          'X-Firebase-Locale': 'es',
        },
        body: JSON.stringify(body),
      },
    );
  } catch {
    throw new ServiceUnavailableException(
      'No se pudo contactar al servicio de verificación.',
    );
  }
  if (response.status === 400)
    throw new BadRequestException(
      'No se pudo validar la solicitud. Revisa los datos y el código.',
    );
  if (!response.ok)
    throw new ServiceUnavailableException(
      'El servicio de verificación no está disponible.',
    );
  return response.json() as Promise<{
    sessionInfo?: string;
    localId?: string;
    idToken?: string;
  }>;
}

const google: CodeProvider = {
  name: 'google-sms',
  async issue(_challenge, phone, captcha) {
    if (!phone || !captcha)
      throw new BadRequestException(
        'Completa el teléfono internacional y la comprobación reCAPTCHA.',
      );
    const { sessionInfo } = await googleRequest('sendVerificationCode', {
      phoneNumber: phone,
      recaptchaToken: captcha,
    });
    if (!sessionInfo)
      throw new ServiceUnavailableException(
        'No se pudo iniciar la verificación.',
      );
    return { handle: sessionInfo };
  },
  async confirm(_challenge, sessionInfo, code) {
    const result = await googleRequest('signInWithPhoneNumber', {
      sessionInfo,
      code,
    });
    return Boolean(result.localId && result.idToken);
  },
};

export function verificationProvider(): CodeProvider {
  if (
    process.env.ACCOUNT_VERIFICATION_PROVIDER === demo.name &&
    process.env.APP_MODE === 'local'
  )
    return demo;
  if (process.env.ACCOUNT_VERIFICATION_PROVIDER === google.name) return google;
  throw new ServiceUnavailableException(
    'La verificación de cuenta está deshabilitada.',
  );
}
