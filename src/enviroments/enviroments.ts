export const enviroment = {
  production: false,
  // Caminho relativo: as chamadas saem do mesmo host que serviu o Angular.
  // O Nginx faz o proxy /api/ -> backend. Ver proxy.conf.json (ng serve) e
  // nginx/default.conf.template (Docker/EC2).
  apiUrl: '/api'
}
