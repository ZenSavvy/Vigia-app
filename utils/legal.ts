import { MARCA } from './marca'
// Datos del responsable que aparecen en el aviso de privacidad y en los
// términos. Van aquí y no repetidos en cada página: cuando cambie el domicilio
// o el correo hay UN archivo que tocar, y no se queda uno de los dos viejo.
export const EMPRESA = 'Zensavvy' // EJEMPLO: confirmar quién opera la app del cliente

// Correo publicado para derechos ARCO y dudas legales. Tiene que existir de
// verdad: es el que revisan Apple y Google al aprobar la app.
export const CORREO_LEGAL = 'ventas@zensavvy.com'

// Domicilio fiscal del responsable. La LFPDPPP lo pide en el aviso de
// privacidad. Vacío = la línea no se dibuja; preferible a inventar una
// dirección, pero hay que llenarlo antes de publicar en las tiendas.
export const DOMICILIO = ''

// Dominio público de la app web. Es el que sirve estas páginas y el que
// verifican las tiendas.
export const SITIO = MARCA.app

// Fecha de la última revisión de los documentos. Se muestra tal cual; si se
// cambia el texto, cámbiala también o el aviso miente sobre su vigencia.
export const VIGENCIA = '21 de agosto de 2026'
