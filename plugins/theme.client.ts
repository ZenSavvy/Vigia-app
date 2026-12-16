// Aplica el tema guardado lo antes posible en el cliente, antes del primer
// pintado, para que no haya destello.
//
// Sin preferencia guardada, la app abre en claro. Antes aquí había una rama
// que abría /adm en oscuro: el portal admin ya vive en su propio repo
// (portal admin, admin.example.com) y esa rama quedó sin razón de ser.
export default defineNuxtPlugin(() => {
  const { init } = useTheme()
  init()
})
