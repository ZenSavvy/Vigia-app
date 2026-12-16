<template>
  <LegalDoc
    title="Aviso de privacidad"
    :updated="VIGENCIA"
    other-href="/terminos"
    other-label="Ver los Términos de servicio"
  >
    <p>
      Este aviso explica qué datos personales recabamos cuando usas {{ MARCA.nombre }}, para qué
      los usamos, con quién los compartimos y cómo puedes controlarlos. Está
      escrito para que se entienda; si algo no queda claro, escríbenos.
    </p>

    <h2>1. Quién es responsable de tus datos</h2>
    <p>
      <strong>{{ EMPRESA }}</strong> es responsable del tratamiento de los datos
      personales que se recaban a través de la aplicación {{ MARCA.nombre }} y del sitio
      <a :href="SITIO">{{ SITIO }}</a>.
    </p>
    <p v-if="DOMICILIO">Domicilio: {{ DOMICILIO }}.</p>
    <p>
      Correo de contacto para asuntos de privacidad:
      <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a>.
    </p>
    <p>
      {{ MARCA.nombre }} se contrata a través de la administración de tu fraccionamiento o
      condominio. Esa administración decide quién entra a la comunidad dentro de
      la app y qué unidad te corresponde; nosotros operamos la plataforma que lo
      hace posible.
    </p>

    <h2>2. Qué datos recabamos</h2>

    <h3>Los que tú nos das</h3>
    <ul>
      <li><strong>Cuenta:</strong> nombre, correo electrónico, contraseña y, si lo capturas, teléfono.</li>
      <li>
        <strong>Inicio de sesión con Google o Apple:</strong> si entras así,
        recibimos tu nombre, tu correo y el identificador que el proveedor asigna
        a tu cuenta. Guardamos ese identificador, no tu contraseña de Google o de
        Apple: nunca la vemos. Si usas «Ocultar mi correo» de Apple, funcionamos
        con el correo enmascarado sin problema.
      </li>
      <li>
        <strong>Invitaciones a visitantes:</strong> el nombre de la persona que
        invitas y la vigencia del acceso. Esos datos los proporcionas tú, así que
        avísale a tu visitante que los estás registrando.
      </li>
      <li>
        <strong>Paquetería y avisos:</strong> la descripción del paquete y quién
        lo recibió, cuando tu comunidad usa ese módulo.
      </li>
    </ul>

    <h3>Los que se generan al usar la app</h3>
    <ul>
      <li>
        <strong>Registro de accesos:</strong> fecha y hora, qué acceso se usó, con
        qué método (código QR, PIN, llave temporal o desde la app) y si la puerta
        se abrió o no.
      </li>
      <li>
        <strong>Fotografía del momento del acceso:</strong> algunos porteros
        toman una imagen al conceder o negar el paso. Cuando existe, queda ligada
        a ese registro.
      </li>
      <li>
        <strong>Tu residencia:</strong> la comunidad y la unidad a la que
        perteneces, tu rol dentro de ella y las membresías que has tenido.
      </li>
      <li>
        <strong>Datos técnicos de la cuenta:</strong> la dirección IP y la fecha
        de tus inicios de sesión, y un registro de las acciones administrativas
        (quién dio de alta a quién, quién cambió un permiso). Sirve para
        investigar un acceso indebido.
      </li>
      <li>
        <strong>Notificaciones:</strong> si las activas, guardamos el
        identificador que tu teléfono o navegador nos da para poder enviártelas,
        junto con la plataforma (iOS, Android o web).
      </li>
    </ul>

    <h3>Lo que no guardamos</h3>
    <ul>
      <li>
        <strong>Datos de tu tarjeta.</strong> Los pagos los procesa Stripe; el
        número de tarjeta nunca pasa por nuestros servidores ni queda en nuestra
        base de datos.
      </li>
      <li>
        <strong>Tu ubicación.</strong> La app no pide ni usa el GPS del teléfono.
      </li>
      <li>
        <strong>Tu agenda, tus fotos o tus archivos.</strong> La app no pide
        acceso a nada de eso.
      </li>
      <li>
        <strong>Datos sensibles.</strong> No pedimos ni tratamos datos de salud,
        origen étnico, creencias, afiliación política o sindical, ni datos
        biométricos.
      </li>
    </ul>

    <h2>3. Para qué usamos los datos</h2>
    <ul>
      <li>Darte acceso a la app y mantener tu sesión iniciada.</li>
      <li>Abrir las puertas y accesos de tu comunidad, y generar tus códigos QR y llaves temporales.</li>
      <li>Mostrarte el historial de entradas de tu unidad y darle a la administración la evidencia de quién entró y cuándo.</li>
      <li>Avisarte de visitas, paquetes, avisos de la comunidad y movimientos de tu cuenta.</li>
      <li>Cobrar tu suscripción, si tienes una.</li>
      <li>Atender lo que nos reportes y arreglar fallas.</li>
      <li>Cumplir obligaciones legales y responder a una autoridad competente cuando lo exija la ley.</li>
    </ul>
    <p>
      <strong>No vendemos tus datos</strong>, no los rentamos y no los usamos
      para mostrarte publicidad ni para armar perfiles comerciales.
    </p>

    <h2>4. Quién más ve tus datos</h2>

    <h3>La administración de tu comunidad</h3>
    <p>
      Los administradores de tu fraccionamiento ven tu nombre, tu correo, tu
      teléfono, la unidad que ocupas y el historial de accesos de esa unidad,
      incluidas las fotografías que tome el portero. Es lo que hace posible el
      control de accesos, y es también el motivo por el que solo entra a tu
      comunidad quien la administración autoriza.
    </p>

    <h3>Proveedores que nos prestan servicio</h3>
    <p>
      Solo tratan los datos por nuestra instrucción y para lo que están
      contratados:
    </p>
    <div class="lgl-scroll">
      <table>
        <thead>
          <tr><th>Proveedor</th><th>Para qué</th><th>Dónde</th></tr>
        </thead>
        <tbody>
          <tr><td>Google Cloud</td><td>Servidores y base de datos donde vive la app</td><td>Estados Unidos</td></tr>
          <tr><td>Firebase Cloud Messaging</td><td>Entregar las notificaciones a tu teléfono</td><td>Estados Unidos</td></tr>
          <tr><td>Stripe</td><td>Procesar los pagos de la suscripción</td><td>Estados Unidos</td></tr>
          <tr><td>Mandrill (Mailchimp)</td><td>Enviar los correos de la app</td><td>Estados Unidos</td></tr>
          <tr><td>Akuvox</td><td>Operar los porteros: enviarles tus códigos y recibir sus eventos</td><td>Internacional</td></tr>
          <tr><td>Hikvision</td><td>Cámaras y video de la comunidad</td><td>Internacional</td></tr>
          <tr><td>Google y Apple</td><td>Verificar tu identidad si entras con su botón</td><td>Estados Unidos</td></tr>
        </tbody>
      </table>
    </div>
    <p>
      Esto implica una <strong>transferencia internacional de datos</strong>: los
      servidores están fuera de México. Al usar {{ MARCA.nombre }} aceptas esa transferencia, que
      es necesaria para prestarte el servicio.
    </p>

    <h3>Autoridades</h3>
    <p>
      Entregamos datos a una autoridad únicamente cuando una orden fundada y
      motivada nos obliga a hacerlo.
    </p>

    <h2>5. Cuánto tiempo conservamos los datos</h2>
    <ul>
      <li>
        <strong>Tu cuenta:</strong> mientras la tengas activa.
      </li>
      <li>
        <strong>Los registros de acceso:</strong> se conservan aunque des de baja
        tu cuenta. Son la evidencia de quién entró a la comunidad y a qué hora, y
        borrarlos dejaría a tu fraccionamiento sin ese respaldo. Lo que sí
        hacemos al darte de baja es desligarlos de tus datos de identificación.
      </li>
      <li>
        <strong>Comprobantes de pago:</strong> el tiempo que exige la ley fiscal.
      </li>
    </ul>

    <h2>6. Cómo eliminar tu cuenta</h2>
    <div class="lgl-note">
      <span class="material-symbols-outlined">delete_forever</span>
      <div>
        <p>
          Puedes darte de baja tú mismo desde la app, en
          <strong>Perfil → Eliminar mi cuenta</strong>, sin pedirle permiso a
          nadie y sin escribirnos.
        </p>
        <p>
          Si ya no puedes entrar a la app, mándanos un correo a
          <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a> desde la
          dirección con la que te registraste y lo hacemos por ti.
        </p>
      </div>
    </div>
    <p>Al eliminar tu cuenta, en ese momento:</p>
    <ul>
      <li>Pierdes el acceso a las puertas: tus membresías se desactivan y tus códigos dejan de servir en los porteros.</li>
      <li>Se cancela tu suscripción, si tenías una.</li>
      <li>Se borran tu nombre, tu correo, tu teléfono, tu foto y los identificadores de Google y Apple.</li>
      <li>Se cierran tus sesiones abiertas y dejas de recibir notificaciones.</li>
      <li>Tu correo queda libre por si algún día quieres volver a registrarte.</li>
    </ul>
    <p>
      Lo único que sobrevive es el historial de accesos ya explicado, sin los
      datos que te identifican.
    </p>

    <h2>7. Tus derechos</h2>
    <p>
      Conforme a la Ley Federal de Protección de Datos Personales en Posesión de
      los Particulares, tienes derecho a <strong>acceder</strong> a tus datos,
      <strong>rectificarlos</strong> si están mal,
      <strong>cancelarlos</strong> y <strong>oponerte</strong> a que los usemos
      para determinado fin. También puedes revocar tu consentimiento y limitar el
      uso o divulgación de tus datos.
    </p>
    <p>
      Para ejercerlos, escribe a
      <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a> indicando tu
      nombre, la dirección de correo de tu cuenta y qué necesitas. Te
      respondemos en un máximo de <strong>20 días hábiles</strong>. Podemos
      pedirte que acredites tu identidad antes de dar información sobre una
      cuenta: es la única forma de evitar que alguien más pida tus datos
      haciéndose pasar por ti.
    </p>
    <p>
      Nombre, correo y unidad no se pueden eliminar mientras tu cuenta siga
      activa dentro de una comunidad: sin ellos la administración no puede saber
      quién entra a su fraccionamiento. Si quieres que desaparezcan, la vía es
      eliminar la cuenta.
    </p>
    <p>
      Si consideras que no atendimos bien tu solicitud, puedes acudir al
      <strong>INAI</strong> (<a href="https://www.inai.org.mx" target="_blank" rel="noopener">inai.org.mx</a>).
    </p>

    <h2>8. Permisos que pide la app</h2>
    <ul>
      <li>
        <strong>Notificaciones:</strong> es el único permiso que pedimos, y es
        opcional. Si lo niegas, la app sigue funcionando; solo no te avisa de
        visitas ni de paquetes. Puedes activarlo o quitarlo cuando quieras desde
        los ajustes de tu teléfono o desde el perfil dentro de la app.
      </li>
      <li>
        <strong>Internet:</strong> necesario para hablar con el servidor.
      </li>
    </ul>

    <h2>9. Qué se guarda en tu dispositivo</h2>
    <p>
      Guardamos en tu teléfono o navegador el token que mantiene tu sesión
      iniciada, tus datos básicos de perfil para que la app abra sin esperar a la
      red, y tu preferencia de tema claro u oscuro. Nada de eso se comparte con
      terceros.
    </p>
    <p>
      <strong>No usamos cookies de rastreo, ni analítica de terceros, ni pixeles
      publicitarios.</strong> Al cerrar sesión o eliminar la app, esa información
      local desaparece.
    </p>

    <h2>10. Menores de edad</h2>
    <p>
      {{ MARCA.nombre }} está dirigida a adultos. No creamos cuentas a menores de edad de forma
      directa: si un menor forma parte de tu hogar, es el titular de la unidad
      quien decide darle acceso y responde por ese uso. Si detectamos una cuenta
      creada por un menor sin autorización de su padre, madre o tutor, la
      eliminamos.
    </p>

    <h2>11. Seguridad</h2>
    <p>
      Las contraseñas se guardan cifradas y no podemos leerlas. Todo el tráfico
      entre la app y el servidor viaja por HTTPS. El acceso a los datos está
      limitado por rol: un administrador solo ve la comunidad que le
      corresponde. Aun así, ningún sistema es infalible; si ocurre una
      vulneración que afecte de forma significativa tus datos, te lo
      informaremos.
    </p>

    <h2>12. Cambios a este aviso</h2>
    <p>
      Si cambiamos este aviso, publicamos la nueva versión en esta misma página y
      actualizamos la fecha del encabezado. Cuando el cambio sea importante, te
      avisamos dentro de la app o por correo antes de que entre en vigor.
    </p>

    <h2>13. Contacto</h2>
    <p>
      Cualquier duda sobre este aviso o sobre el manejo de tus datos:
      <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a>.
    </p>
  </LegalDoc>
</template>

<script setup lang="ts">
// Página pública: sin `middleware: 'auth'` a propósito. Las tiendas abren esta
// URL sin sesión, y quien viene a darse de baja muchas veces ya no puede entrar.
definePageMeta({ layout: false })

import { EMPRESA, CORREO_LEGAL, DOMICILIO, SITIO, VIGENCIA } from '~/utils/legal'
</script>
