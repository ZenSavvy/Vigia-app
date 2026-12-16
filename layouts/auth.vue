<template>
  <div class="page-container">
    <slot />
    <!-- Aquí cae quien llega desde la web, así que aquí tiene que verse la
         invitación a instalar. Sin barra de navegación abajo, va pegado al
         borde. -->
    <AppInstallBanner :raised="false" />
  </div>
</template>
