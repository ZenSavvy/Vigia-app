// Configuración pública de Firebase (web push). NO es secreta — se puede
// commitear y va embebida en el cliente. Vacía hasta crear el proyecto de Firebase del cliente:
//   Firebase Console → Configuración del proyecto → Tus apps → app Web (</>)
//
// ⚠️ Estos son placeholders. Reemplaza con los valores reales de tu app Web.
export const firebaseConfig = {
  apiKey:            '',
  authDomain:        '',
  projectId:         '',
  storageBucket:     '',
  messagingSenderId: '',
  appId:             '',
}

// Clave VAPID (Web Push certificate):
//   Firebase Console → Cloud Messaging → Configuración web → Generar par de claves
export const vapidKey = ''
