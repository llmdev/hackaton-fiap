// Configuração do app lida do ambiente do Expo (variáveis EXPO_PUBLIC_*, ver apps/mobile/.env.example).

/** Endereço do web, onde ficam a API e o Better Auth. No celular, use o IP da máquina, não localhost. */
export const API_URL = (process.env['EXPO_PUBLIC_API_URL'] ?? 'http://localhost:3000').replace(/\/$/, '');

/** Scheme do app (app.json): é a origem que o servidor aceita do mobile. */
export const APP_SCHEME = 'rotininha';
