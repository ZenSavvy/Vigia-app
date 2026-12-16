<template>
  <LegalDoc
    title="Términos de servicio"
    :updated="VIGENCIA"
    other-href="/privacidad"
    other-label="Ver el Aviso de privacidad"
  >
    <p>
      Estos términos son el acuerdo entre tú y {{ EMPRESA }} por el uso de {{ MARCA.nombre }}.
      Al crear una cuenta o usar la app, los aceptas. Si no estás de acuerdo con
      algo, no uses el servicio.
    </p>

    <h2>1. Qué es {{ MARCA.nombre }}</h2>
    <p>
      {{ MARCA.nombre }} es una plataforma de control de accesos para fraccionamientos y
      condominios. Permite abrir accesos desde el teléfono, generar códigos para
      visitantes, consultar el historial de entradas, ver cámaras, recibir avisos
      de la administración y llevar el registro de paquetería, según los módulos
      que tenga contratados tu comunidad.
    </p>
    <p>
      El servicio lo presta <strong>{{ EMPRESA }}</strong>. Contacto:
      <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a>.
    </p>

    <h2>2. Tu cuenta</h2>
    <ul>
      <li>Debes ser mayor de edad y dar información verdadera.</li>
      <li>Tu cuenta es personal e intransferible.</li>
      <li>
        Eres responsable de tu contraseña y de lo que se haga con tu sesión. Si
        crees que alguien más entró a tu cuenta, cámbiala y avísanos.
      </li>
      <li>
        Necesitas verificar tu correo para usar la app. Sin eso no podemos
        garantizar que la cuenta sea tuya.
      </li>
    </ul>

    <h2>3. Cómo se obtiene acceso a una comunidad</h2>
    <p>
      Tener cuenta en {{ MARCA.nombre }} no te da acceso a ninguna comunidad. El acceso lo
      concede la administración de tu fraccionamiento, mediante una invitación o
      un código de reclamo, y queda ligado a una unidad.
    </p>
    <p>
      <strong>La administración puede revocarlo en cualquier momento</strong> —por
      ejemplo, si dejas de vivir ahí o si hay un adeudo, según sus propias
      reglas—. Esa decisión es de tu comunidad, no nuestra: en un conflicto sobre
      quién debe tener acceso, la vía es tu administración. Nosotros solo
      ejecutamos lo que ella determina.
    </p>

    <h2>4. Uso aceptable</h2>
    <p>Al usar {{ MARCA.nombre }} te comprometes a no:</p>
    <ul>
      <li>Compartir tu contraseña, tu código QR personal o tus llaves temporales con quien no deba entrar.</li>
      <li>Dar acceso a personas que la administración de tu comunidad no autorizaría.</li>
      <li>Usar los registros de acceso, las cámaras o los datos de otros residentes para vigilar, acosar o molestar a alguien.</li>
      <li>Intentar entrar a cuentas, unidades o comunidades que no te corresponden.</li>
      <li>Manipular, dañar o interferir con los porteros, cámaras u otros equipos.</li>
      <li>Automatizar el uso del servicio, extraer datos de forma masiva o hacer ingeniería inversa de la app.</li>
      <li>Publicar contenido ilegal, ofensivo o falso en los avisos o en los datos que capturas.</li>
    </ul>
    <p>
      Un código de acceso compartido sigue siendo tu responsabilidad: si entra
      alguien con él, para el sistema entraste tú.
    </p>

    <h2>5. Suscripciones y pagos</h2>
    <ul>
      <li>
        Algunas funciones requieren una suscripción de pago. El precio y lo que
        incluye se te muestran antes de contratar.
      </li>
      <li>
        Los cobros los procesa <strong>Stripe</strong>. Nosotros no guardamos los
        datos de tu tarjeta.
      </li>
      <li>
        La suscripción se <strong>renueva automáticamente</strong> al final de
        cada periodo, hasta que la canceles.
      </li>
      <li>
        Puedes cancelar cuando quieras desde la app. La cancelación surte efecto
        al terminar el periodo que ya pagaste; conservas el servicio hasta esa
        fecha.
      </li>
      <li>
        Los periodos ya pagados no se reembolsan, salvo que la ley lo exija o que
        el servicio haya fallado por causa nuestra.
      </li>
      <li>
        Si el cobro no pasa, podemos suspender las funciones de pago después de
        avisarte. Las funciones que tu comunidad tenga contratadas por su cuenta
        no se ven afectadas.
      </li>
      <li>
        Podemos cambiar los precios avisándote con al menos 30 días de
        anticipación. Si no estás de acuerdo, puedes cancelar antes de que
        apliquen.
      </li>
    </ul>

    <h2>6. Disponibilidad del servicio</h2>
    <div class="lgl-note">
      <span class="material-symbols-outlined">warning</span>
      <div>
        <p>
          <strong>{{ MARCA.nombre }} no es un sistema de emergencia.</strong> No sustituye a la
          seguridad física de tu comunidad, ni a la policía, ni a un sistema de
          alarma monitoreada. Ante una emergencia, llama al 911.
        </p>
      </div>
    </div>
    <p>
      Hacemos lo razonable por mantener el servicio disponible, pero no
      garantizamos que funcione sin interrupciones. Abrir una puerta desde la app
      depende de tu conexión, de la del portero y de servicios de terceros
      (Akuvox, Hikvision, Google, Apple). Cualquiera de ellos puede fallar por
      causas fuera de nuestro control.
    </p>
    <p>
      Por eso tu comunidad debe conservar siempre una forma alterna de entrar.
      Podemos suspender el servicio temporalmente por mantenimiento; cuando esté
      planeado, avisamos antes.
    </p>

    <h2>7. Lo que tú capturas</h2>
    <p>
      Los datos que registras —nombres de visitantes, avisos, descripciones de
      paquetes— siguen siendo tuyos. Nos das permiso de almacenarlos y mostrarlos
      dentro de la app a quien corresponda, solo para prestarte el servicio.
    </p>
    <p>
      Respondes por lo que capturas: si registras a un visitante, debes tener su
      consentimiento para dar sus datos.
    </p>

    <h2>8. Propiedad</h2>
    <p>
      La app, su código, su diseño, la marca {{ MARCA.nombre }} y su documentación son
      propiedad de {{ EMPRESA }}. Te damos una licencia personal, limitada y
      revocable para usar la app; nada aquí te transfiere la propiedad de nada.
    </p>

    <h2>9. Suspensión y terminación</h2>
    <p>
      Podemos suspender o cerrar una cuenta que incumpla estos términos, que
      ponga en riesgo la seguridad de una comunidad o que se use para un fin
      ilegal. Cuando sea posible, avisamos antes y explicamos el motivo.
    </p>
    <p>
      Tú puedes irte cuando quieras: elimina tu cuenta desde
      <strong>Perfil → Eliminar mi cuenta</strong>. Lo que pasa con tus datos al
      hacerlo está explicado en el
      <NuxtLink to="/privacidad">Aviso de privacidad</NuxtLink>.
    </p>

    <h2>10. Responsabilidad</h2>
    <p>
      El servicio se presta «tal cual». Dentro de lo que permite la ley, no
      respondemos por daños indirectos ni por lucro cesante, ni por robos,
      intrusiones o daños derivados de una falla de los equipos, de la red o de
      los proveedores de tu comunidad.
    </p>
    <p>
      Cuando exista responsabilidad de nuestra parte, se limita al monto que hayas
      pagado por el servicio en los últimos 12 meses.
    </p>
    <p>
      Nada de esto limita los derechos que la ley te reconoce como consumidor ni
      nuestra responsabilidad por dolo o negligencia grave.
    </p>

    <h2>11. Cambios</h2>
    <p>
      Podemos actualizar estos términos. La versión vigente siempre está en esta
      página, con su fecha. Si el cambio es importante, te avisamos dentro de la
      app o por correo antes de que aplique. Seguir usando {{ MARCA.nombre }} después de esa
      fecha significa que lo aceptas.
    </p>

    <h2>12. Ley aplicable</h2>
    <p>
      Estos términos se rigen por las leyes de los Estados Unidos Mexicanos. Para
      cualquier controversia, las partes se someten a los tribunales competentes
      en México, sin perjuicio de que como consumidor puedas acudir a la
      <strong>PROFECO</strong>.
    </p>

    <h2>13. Contacto</h2>
    <p>
      Dudas sobre estos términos:
      <a :href="`mailto:${CORREO_LEGAL}`">{{ CORREO_LEGAL }}</a>.
    </p>
  </LegalDoc>
</template>

<script setup lang="ts">
// Igual que el aviso de privacidad: página pública, sin sesión.
definePageMeta({ layout: false })

import { EMPRESA, CORREO_LEGAL, VIGENCIA } from '~/utils/legal'
</script>
