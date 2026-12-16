import { MARCA } from './marca'
// El portal admin ya no vive en esta app: tiene su propio repo y
// su propio dominio. Sus rutas no llevan el prefijo /adm (/login,
// /comunidades/...). La sesión tampoco se comparte —otro origen, otro
// almacenamiento—, así que siempre se entra por su /login.
export const ADMIN_URL = MARCA.admin
export const ADMIN_LOGIN_URL = `${ADMIN_URL}/login`
