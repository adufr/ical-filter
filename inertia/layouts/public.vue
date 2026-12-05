<script setup lang="ts">
import { Link } from '@inertiajs/vue3'
import { Moon, Plus, Sun } from '@lucide/vue'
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
        <p>
          <a
            href="https://arthurdufour.dev"
            target="_blank"
            rel="noopener noreferrer"
            class="hover:text-foreground"
            >Arthur Dufour</a
          >
          © {{ new Date().getFullYear() }}. All rights reserved.
        </p>
        <div class="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" as-child>
            <a
              href="https://bsky.app/profile/arthurdufour.dev"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow Arthur Dufour on Bluesky"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037c-.856 3.061-3.978 3.842-6.755 3.37c4.854.826 6.089 3.562 3.422 6.299c-5.065 5.196-7.28-1.304-7.847-2.97c-.104-.305-.152-.448-.153-.327c0-.121-.05.022-.153.327c-.568 1.666-2.782 8.166-7.847 2.97c-2.667-2.737-1.432-5.473 3.422-6.3c-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"
                />
              </svg>
            </a>
          </Button>
          <Button variant="ghost" size="icon-sm" as-child>
            <a
              href="https://github.com/adufr/ical-filter"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View the source on GitHub"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M12 .297c-6.63 0-12 5.373-12 12c0 5.303 3.438 9.8 8.205 11.385c.6.113.82-.258.82-.577c0-.285-.01-1.04-.015-2.04c-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729c1.205.084 1.838 1.236 1.838 1.236c1.07 1.835 2.809 1.305 3.495.998c.108-.776.417-1.305.76-1.605c-2.665-.3-5.466-1.332-5.466-5.93c0-1.31.465-2.38 1.235-3.22c-.135-.303-.54-1.523.105-3.176c0 0 1.005-.322 3.3 1.23c.96-.267 1.98-.399 3-.405c1.02.006 2.04.138 3 .405c2.28-1.552 3.285-1.23 3.285-1.23c.645 1.653.24 2.873.12 3.176c.765.84 1.23 1.91 1.23 3.22c0 4.61-2.805 5.625-5.475 5.92c.42.36.81 1.096.81 2.22c0 1.606-.015 2.896-.015 3.286c0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
                />
              </svg>
            </a>
          </Button>
        </div>
      </div>
    </footer>
  </div>
</template>
