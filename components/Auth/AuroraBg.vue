<template>
  <!--
    Fondo liso de login y registro. Las manchas difuminadas («aurora») se
    quitaron al pasar a la marca Vaivén: el manual pide fondos sin luces.
    El degradado hueso (o tinta en noche) lo pinta .aurora con --lg-bg/--lg-bg2.
  -->
  <div class="aurorabg" aria-hidden="true" />
</template>

<style scoped lang="scss">
.aurorabg { position: absolute; inset: 0; overflow: hidden; }
</style>
