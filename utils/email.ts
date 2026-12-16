// Validación de correo compartida por los formularios que mandan algo a una
// dirección (recuperar contraseña, invitar al hogar).
//
// Sin esto, "name@" pasaba: la app respondía "te enviamos el enlace" sobre una
// dirección que no puede recibir nada, y quien se equivocó al teclear nunca se
// enteraba (QA PrimeTestLab Nº 6679, M-06 y S-03).
//
// Es el mismo criterio que usa el backend (URI::MailTo::EMAIL_REGEXP): parte
// local, arroba, dominio con al menos un punto. No pretende decidir si el buzón
// existe —eso solo lo sabe el servidor de correo—, sino atajar el error de dedo.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

export function isValidEmail(value: string): boolean {
  return EMAIL_RE.test(value.trim())
}

/** Mensaje único, para que los formularios no lo escriban cada uno a su modo. */
export const EMAIL_INVALID_MSG = 'Escribe un correo completo, por ejemplo nombre@correo.com'
