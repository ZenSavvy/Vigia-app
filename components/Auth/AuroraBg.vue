<template>
  <div class="aurorabg">
    <div class="aurorabg__blob aurorabg__blob--1" />
    <div class="aurorabg__blob aurorabg__blob--2" />
    <div class="aurorabg__blob aurorabg__blob--3" />
    <div class="aurorabg__blob aurorabg__blob--4" />
    <div class="aurorabg__veil" />
  </div>
</template>

<style scoped lang="scss">
.aurorabg { position: absolute; inset: 0; overflow: hidden; }
.aurorabg__blob { position: absolute; border-radius: 50%; filter: blur(46px); }
.aurorabg__blob--1 { width: 300px; height: 300px; top: -70px; left: -60px; background: var(--lg-accent); opacity: 0.42; animation: lgFloatA 14s ease-in-out infinite; }
.aurorabg__blob--2 { width: 260px; height: 260px; top: 120px; right: -90px; background: var(--lg-blob2); opacity: 0.5; animation: lgFloatB 17s ease-in-out infinite; }
.aurorabg__blob--3 { width: 320px; height: 320px; bottom: -120px; left: -40px; background: var(--lg-accent-deep); opacity: 0.34; animation: lgFloatC 20s ease-in-out infinite; }
.aurorabg__blob--4 { width: 200px; height: 200px; bottom: 90px; right: -50px; background: var(--lg-accent); opacity: 0.3; animation: lgFloatA 22s ease-in-out infinite reverse; }
.aurorabg__veil { position: absolute; inset: 0; background: radial-gradient(120% 80% at 50% 30%, rgba(255, 255, 255, 0.25), transparent); }

// Sin :global(): al anidarlo, el compilador de estilos con scope se comía el
// descendiente y dejaba las declaraciones sobre .aurora — el `opacity: 0.32`
// del blob 4 terminaba atenuando TODO el login en modo oscuro. Anidado normal
// funciona: el atributo de scope solo se agrega al último selector.
.aurora.is-night {
  .aurorabg__blob--1 { opacity: 0.55; }
  .aurorabg__blob--2 { opacity: 0.4; }
  .aurorabg__blob--3 { opacity: 0.6; }
  .aurorabg__blob--4 { opacity: 0.32; }
  .aurorabg__veil { background: radial-gradient(120% 80% at 50% 30%, transparent, rgba(4, 5, 8, 0.5)); }
}
</style>
