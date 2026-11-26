export const enviroment = {
  production: true,
  // Mesmo valor do dev: em produção o Nginx serve o front e faz proxy de /api/.
  // Nunca usar localhost:8080 aqui (o navegador resolveria para a máquina do usuário).
  apiUrl: '/api'
};
