<template>
  <div class="no-unit-state">
    <div class="no-unit-state__icon">
      <span class="material-symbols-outlined">home_work</span>
    </div>
    <h2>Activa tu unidad</h2>
    <p>Ingresa el código de activación que te dio tu administrador, o el código de tu familiar para unirte a su hogar.</p>
    <NuxtLink to="/reclamar" class="btn-primary" style="text-decoration:none; display:inline-flex; align-items:center; gap:0.625rem;">
      <span class="material-symbols-outlined">qr_code_scanner</span>
      Ingresar código
    </NuxtLink>
  </div>
</template>

<style scoped lang="scss">
.no-unit-state {
  display: flex; flex-direction: column; align-items: center; gap: 1rem;
  text-align: center; padding: 3rem 1rem;
  h2 { font-size: 1.25rem; font-weight: 700; color: var(--text-dark); }
  p  { font-size: 0.875rem; color: var(--text-muted); line-height: 1.5; max-width: 280px; }
  // .btn-primary es width:100%; en escritorio cruzaba toda la pantalla.
  .btn-primary { max-width: 400px; justify-content: center; }
  &__icon {
    width: 80px; height: 80px; border-radius: 1.25rem;
    background: rgba(29, 78, 237,0.1); display: flex; align-items: center; justify-content: center;
    .material-symbols-outlined { font-size: 40px; color: var(--primary); }
  }
}
</style>
