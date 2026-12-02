<script setup lang="ts">
import { Head } from '@inertiajs/vue3'

const steps = [
  {
    icon: 'i-lucide-link',
    title: 'Paste a calendar link',
    description: 'Any iCalendar (.ics or webcal://) feed: Google, Outlook, school, sports club…',
  },
  {
    icon: 'i-lucide-filter',
    title: 'Keep what matters',
    description: 'Add rules on the title, description or location, and see the result live.',
  },
  {
    icon: 'i-lucide-share-2',
    title: 'Subscribe and share',
    description: 'Get a short link that stays in sync. Anyone can subscribe or reuse your rules.',
  },
]

const features = [
  {
    icon: 'i-lucide-list-filter',
    title: 'Powerful filtering',
    description: 'Contains, equals, starts or ends with, or full regular expressions.',
  },
  {
    icon: 'i-lucide-replace',
    title: 'Rename events',
    description: 'Clean up titles and locations: strip prefixes, fix typos, translate labels.',
  },
  {
    icon: 'i-lucide-eye',
    title: 'Live preview',
    description: 'See exactly which upcoming events are kept before you subscribe.',
  },
  {
    icon: 'i-lucide-users',
    title: 'Shareable calendars',
    description: 'Every saved calendar has a short id that others can subscribe to or duplicate.',
  },
  {
    icon: 'i-lucide-lock',
    title: 'Private sources stay private',
    description:
      'Only you see the source URL unless you choose to share it. We store only what you save.',
  },
  {
    icon: 'i-lucide-user-x',
    title: 'No account',
    description: 'Free and anonymous. A private edit link is all you need to change a calendar.',
  },
]
</script>

<template>
  <Head title="Filter any iCalendar feed" />

  <UPageHero
    headline="Free · No account · Open source"
    title="Filter events from any calendar feed"
    description="Keep only the events you care about, rename them, and share the result as a calendar anyone can subscribe to."
    :links="[
      { label: 'Create a calendar', icon: 'i-lucide-plus', to: '/calendars/new', size: 'xl' },
      {
        label: 'My calendars',
        to: '/calendars',
        color: 'neutral',
        variant: 'subtle',
        size: 'xl',
        trailingIcon: 'i-lucide-arrow-right',
      },
    ]"
    :ui="{ title: 'text-balance', description: 'text-balance' }"
  />

  <UPageSection title="How it works" :ui="{ container: 'pt-0 sm:pt-0 lg:pt-0' }">
    <ol class="grid gap-6 md:grid-cols-3">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="relative rounded-xl border border-default bg-elevated/40 p-6"
      >
        <span class="absolute top-4 right-5 text-4xl font-black text-primary/15">
          {{ index + 1 }}
        </span>
        <UIcon :name="step.icon" class="mb-3 size-7 text-primary" />
        <h3 class="font-semibold text-highlighted">{{ step.title }}</h3>
        <p class="mt-1 text-sm text-muted">{{ step.description }}</p>
      </li>
    </ol>
  </UPageSection>

  <UPageSection title="Everything you need, nothing you don't" :features="features" />
</template>
