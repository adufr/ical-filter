<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3'
import {
  ArrowRight,
  Eye,
  Filter,
  Link2,
  ListFilter,
  Lock,
  Plus,
  Replace,
  Share2,
  UserX,
  Users,
} from '@lucide/vue'
import { Button } from '~/components/ui/button'

const steps = [
  {
    icon: Link2,
    title: 'Paste a calendar link',
    description: 'Any iCalendar (.ics or webcal://) feed: Google, Outlook, school, sports club…',
  },
  {
    icon: Filter,
    title: 'Keep what matters',
    description: 'Add rules on the title, description or location, and see the result live.',
  },
  {
    icon: Share2,
    title: 'Subscribe and share',
    description: 'Get a short link that stays in sync. Anyone can subscribe or reuse your rules.',
  },
]

const features = [
  {
    icon: ListFilter,
    title: 'Powerful filtering',
    description: 'Contains, equals, starts or ends with, or full regular expressions.',
  },
  {
    icon: Replace,
    title: 'Rename events',
    description: 'Clean up titles and locations: strip prefixes, fix typos, translate labels.',
  },
  {
    icon: Eye,
    title: 'Live preview',
    description: 'See exactly which upcoming events are kept before you subscribe.',
  },
  {
    icon: Users,
    title: 'Shareable calendars',
    description: 'Every saved calendar has a short id that others can subscribe to or duplicate.',
  },
  {
    icon: Lock,
    title: 'Private sources stay private',
    description:
      'Only you see the source URL unless you choose to share it. We store only what you save.',
  },
  {
    icon: UserX,
    title: 'No account',
    description: 'Free and anonymous. A private edit link is all you need to change a calendar.',
  },
]
</script>

<template>
  <Head title="Filter any iCalendar feed" />

  <section class="mx-auto max-w-6xl px-4 pt-20 pb-16 text-center sm:px-6 sm:pt-28">
    <p
      class="mx-auto mb-6 inline-flex rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground"
    >
      Free · No account · Open source
    </p>
    <h1 class="mx-auto max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
      Filter events from any calendar feed
    </h1>
    <p class="mx-auto mt-6 max-w-2xl text-lg text-balance text-muted-foreground">
      Keep only the events you care about, rename them, and share the result as a calendar anyone
      can subscribe to.
    </p>
    <div class="mt-10 flex flex-wrap justify-center gap-3">
      <Button size="lg" as-child>
        <Link href="/calendars/new"><Plus /> Create a calendar</Link>
      </Button>
      <Button size="lg" variant="outline" as-child>
        <Link href="/calendars">My calendars <ArrowRight /></Link>
      </Button>
    </div>
  </section>

  <section class="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
    <h2 class="mb-8 text-center text-2xl font-semibold tracking-tight sm:text-3xl">How it works</h2>
    <ol class="grid gap-4 md:grid-cols-3">
      <li v-for="(step, index) in steps" :key="step.title" class="relative rounded-xl border p-6">
        <span class="absolute top-4 right-5 font-mono text-sm text-muted-foreground">
          0{{ index + 1 }}
        </span>
        <component :is="step.icon" class="mb-4 size-6" />
        <h3 class="font-medium">{{ step.title }}</h3>
        <p class="mt-1 text-sm text-muted-foreground">{{ step.description }}</p>
      </li>
    </ol>
  </section>

  <section class="border-t bg-muted/40">
    <div class="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <h2 class="mb-10 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
        Everything you need, nothing you don't
      </h2>
      <ul class="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="feature in features" :key="feature.title" class="flex gap-4">
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background"
          >
            <component :is="feature.icon" class="size-4" />
          </span>
          <div>
            <h3 class="font-medium">{{ feature.title }}</h3>
            <p class="mt-1 text-sm text-muted-foreground">{{ feature.description }}</p>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
