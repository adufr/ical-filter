<script setup lang="ts">
import AppLogo from '~/components/app_logo.vue'
</script>

<template>
  <div class="flex min-h-screen flex-col bg-default">
    <header
      class="sticky top-0 z-50 border-b border-default bg-default/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl"
    >
      <UContainer class="flex h-16 items-center justify-between gap-4">
        <ULink to="/" aria-label="iCalFilter home"><AppLogo /></ULink>

        <div class="flex items-center gap-1 sm:gap-2">
          <UButton to="/calendars" color="neutral" variant="ghost" label="My calendars" />
          <UColorModeButton color="neutral" variant="ghost" />
          <UButton to="/calendars/new" icon="i-lucide-plus" label="New" />
        </div>
      </UContainer>
    </header>

    <main class="flex-1"><slot /></main>

    <footer class="border-t border-default bg-elevated/25">
      <UContainer
        class="flex flex-col gap-2 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between"
      >
        <p>iCalFilter: free, no account required.</p>
        <a
          href="https://github.com/adufr/ical-filter"
          class="inline-flex items-center gap-1 hover:text-highlighted"
        >
          <UIcon name="i-simple-icons-github" /> Source
        </a>
      </UContainer>
    </footer>
  </div>
</template>
