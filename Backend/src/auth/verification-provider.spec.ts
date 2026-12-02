import { verificationProvider } from './verification-provider';

describe('proveedores de verificación', () => {
  const original = { ...process.env };
  afterEach(() => {
    process.env = { ...original };
    jest.restoreAllMocks();
  });

  it('limita el código simulado a su desafío y al modo local', async () => {
    Object.assign(process.env, {
      APP_MODE: 'local',
      JWT_SECRET: 'test-only-signing-key',
      ACCOUNT_VERIFICATION_PROVIDER: 'local-demo',
    });
    const provider = verificationProvider();
    const result = await provider.issue('one');
    expect(result.demoCode).toMatch(/^\d{6}$/);
    expect(await provider.confirm('one', result.handle, result.demoCode!)).toBe(
      true,
    );
    expect(await provider.confirm('two', result.handle, result.demoCode!)).toBe(
      false,
    );
    process.env.APP_MODE = 'production';
    expect(verificationProvider).toThrow('deshabilitada');
  });

  it('envía el contrato REST de Google y descarta los tokens que recibe', async () => {
    Object.assign(process.env, {
      ACCOUNT_VERIFICATION_PROVIDER: 'google-sms',
      GOOGLE_IDENTITY_API_KEY: 'mock-key',
    });
    const api = jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ sessionInfo: 'mock-session' }))
      .mockResolvedValueOnce(
        Response.json({ localId: 'mock-user', idToken: 'mock-token' }),
      );
    const provider = verificationProvider();
    const result = await provider.issue(
      'local-id',
      '+12025550101',
      'mock-captcha',
    );
    expect(result).toEqual({ handle: 'mock-session' });
    expect(await provider.confirm('local-id', result.handle, '123456')).toBe(
      true,
    );
    expect(JSON.parse(String(api.mock.calls[0][1]?.body))).toEqual({
      phoneNumber: '+12025550101',
      recaptchaToken: 'mock-captcha',
    });
    expect(JSON.parse(String(api.mock.calls[1][1]?.body))).toEqual({
      sessionInfo: 'mock-session',
      code: '123456',
    });
  });
});
