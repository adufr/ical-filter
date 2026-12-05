<script setup lang="ts">
import { Link } from '@inertiajs/vue3'
import { CodeXml, Moon, Plus, Sun } from '@lucide/vue'
import { useDark, useToggle } from '@vueuse/core'
import AppLogo from '~/components/app_logo.vue'
import { Button } from '~/components/ui/button'

const isDark = useDark()
const toggleDark = useToggle(isDark)
</script>

<template>
  <div class="flex min-h-screen flex-col bg-background">
    <header
      class="sticky top-0 z-50 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl"
    >
      <div
        class="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Link href="/" aria-label="iCalFilter home"><AppLogo /></Link>

        <div class="flex items-center gap-1 sm:gap-2">
          <Button variant="ghost" size="sm" as-child>
            <Link href="/calendars">My calendars</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            :aria-label="isDark ? 'Switch to light mode' : 'Switch to dark mode'"
            @click="toggleDark()"
          >
            <Sun v-if="isDark" />
            <Moon v-else />
          </Button>
          <Button size="sm" as-child>
            <Link href="/calendars/new"><Plus /> New</Link>
          </Button>
        </div>
      </div>
    </header>

    <main class="flex-1"><slot /></main>

    <footer class="border-t">
      <div
        class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6"
      >
        <p>iCalFilter: free, no account required.</p>
        <a
          href="https://github.com/adufr/ical-filter"
          class="inline-flex items-center gap-1 hover:text-foreground"
        >
          <CodeXml class="size-4" /> Source
        </a>
      </div>
    </footer>
  </div>
</template>
