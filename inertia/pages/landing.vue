<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3'
import {
  ArrowRight,
  Eye,
  Filter,
  Link2,
  ListFilter,
  Lock,
  Merge,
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
    title: 'Paste one or more links',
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

// Demo for the hero card: two feeds in one list, rows with kept=false fade out on a loop.
const demoSources = { club: 'Club', league: 'League' }
const demoColors = { club: 'bg-violet-500', league: 'bg-amber-500' }
const demoEvents = [
  { time: '09:00', title: 'U12 Training', source: 'club', kept: true },
  { time: '10:30', title: 'Parents meeting', source: 'club', kept: false },
  { time: '14:00', title: 'U12 Match vs. Lyon', source: 'league', kept: true },
  { time: '16:00', title: 'U15 Match vs. Nice', source: 'league', kept: false },
  { time: '18:30', title: 'U12 Team dinner', source: 'club', kept: true },
] as const

const features = [
  {
    icon: Merge,
    title: 'Merge calendars',
    description: 'Combine up to 10 feeds into one, with a timezone for each and no duplicates.',
  },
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
  <Head title="Filter and merge iCalendar feeds" />

  <div class="relative isolate overflow-hidden">
    <!-- Grid + glow backdrop, faded at the edges so it never competes with the content. -->
    <div
      aria-hidden="true"
      class="landing-grid pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
    />
    <div
      aria-hidden="true"
      class="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[32rem] w-[56rem] -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl motion-safe:animate-[landing-drift_14s_ease-in-out_infinite]"
    />

    <section
      class="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-20 pb-20 sm:px-6 sm:pt-28 lg:grid-cols-[1.1fr_1fr]"
    >
      <div class="text-center lg:text-left">
        <p
          class="inline-flex items-center gap-2 rounded-full border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-700"
        >
          <span class="relative flex size-2">
            <span
              class="absolute inline-flex size-full rounded-full bg-violet-400 opacity-75 motion-safe:animate-ping"
            />
            <span class="relative inline-flex size-2 rounded-full bg-violet-500" />
          </span>
          Free · No account · Open source
        </p>
        <h1
          class="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-6xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:delay-100 motion-safe:fill-mode-both"
        >
          Filter and merge
          <span
            class="bg-gradient-to-r from-violet-600 via-purple-400 to-violet-600 bg-[length:200%_auto] bg-clip-text text-transparent motion-safe:animate-[landing-shine_6s_linear_infinite]"
          >
            any calendar feed
          </span>
        </h1>
        <p
          class="mx-auto mt-6 max-w-xl text-lg text-balance text-muted-foreground lg:mx-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:delay-200 motion-safe:fill-mode-both"
        >
          Bring several calendars together, keep only the events you care about, and share the
          result as one calendar anyone can subscribe to.
        </p>
        <div
          class="mt-10 flex flex-wrap justify-center gap-3 lg:justify-start motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700 motion-safe:delay-300 motion-safe:fill-mode-both"
        >
          <Button size="lg" class="shadow-lg shadow-violet-500/20" as-child>
            <Link href="/calendars/new"><Plus /> Create a calendar</Link>
          </Button>
          <Button size="lg" variant="outline" class="bg-background/60 backdrop-blur" as-child>
            <Link href="/calendars">My calendars <ArrowRight /></Link>
          </Button>
        </div>
      </div>

      <!-- Hero visual: two feeds being merged and filtered live. Decorative, so hidden from screen readers. -->
      <div
        aria-hidden="true"
        class="relative mx-auto w-full max-w-md motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-1000 motion-safe:delay-300 motion-safe:fill-mode-both"
      >
        <div class="absolute -inset-px rounded-2xl bg-gradient-to-b from-violet-500/40 to-border" />
        <div class="relative rounded-2xl bg-card/90 p-5 shadow-2xl backdrop-blur-xl">
          <div class="mb-3 flex items-center gap-2 text-xs font-medium">
            <template v-for="(name, key, index) in demoSources" :key="key">
              <Plus v-if="index > 0" class="size-3 text-muted-foreground" />
              <span class="flex items-center gap-2 rounded-full border px-2.5 py-1">
                <span class="size-1.5 rounded-full" :class="demoColors[key]" /> {{ name }}
              </span>
            </template>
            <ArrowRight class="size-3 text-muted-foreground" />
            <span class="rounded-full bg-muted px-2.5 py-1">One calendar</span>
          </div>
          <div class="flex items-center justify-between border-b pb-4">
            <div class="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Filter class="size-3.5 text-violet-500" />
              title contains <span class="rounded bg-muted px-1.5 py-0.5 text-foreground">U12</span>
            </div>
            <span class="font-mono text-xs text-violet-500">● live</span>
          </div>
          <ul class="mt-3 space-y-1">
            <li
              v-for="(event, index) in demoEvents"
              :key="event.title"
              class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
              :class="event.kept ? 'landing-kept' : 'landing-dropped'"
              :style="{ animationDelay: `${index * 120}ms` }"
            >
              <span class="font-mono text-xs text-muted-foreground">{{ event.time }}</span>
              <span class="size-1.5 rounded-full" :class="demoColors[event.source]" />
              <span class="landing-title">{{ event.title }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>

  <section class="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
    <h2 class="landing-reveal mb-10 text-center text-2xl font-semibold tracking-tight sm:text-3xl">
      How it works
    </h2>
    <ol class="grid gap-4 md:grid-cols-3">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="landing-reveal group relative overflow-hidden rounded-2xl border bg-card p-6 transition duration-300 hover:-translate-y-1 hover:border-violet-500/40 hover:shadow-xl hover:shadow-violet-500/10"
      >
        <div
          class="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-violet-500/0 blur-2xl transition duration-500 group-hover:bg-violet-500/15"
        />
        <span class="absolute top-5 right-6 font-mono text-sm text-muted-foreground">
          0{{ index + 1 }}
        </span>
        <span
          class="mb-5 flex size-10 items-center justify-center rounded-xl bg-violet-500 text-white shadow-lg shadow-violet-500/25"
        >
          <component :is="step.icon" class="size-5" />
        </span>
        <h3 class="font-medium">{{ step.title }}</h3>
        <p class="mt-1 text-sm text-muted-foreground">{{ step.description }}</p>
      </li>
    </ol>
  </section>

  <section class="relative border-t bg-muted/30">
    <div
      aria-hidden="true"
      class="absolute inset-x-0 -top-px mx-auto h-px max-w-3xl bg-gradient-to-r from-transparent via-violet-500/60 to-transparent"
    />
    <div class="mx-auto max-w-6xl px-4 py-24 sm:px-6">
      <h2
        class="landing-reveal mb-12 text-center text-2xl font-semibold tracking-tight sm:text-3xl"
      >
        Everything you need, nothing you don't
      </h2>
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li
          v-for="feature in features"
          :key="feature.title"
          class="landing-reveal group flex gap-4 rounded-2xl border border-transparent p-5 transition duration-300 hover:border-border hover:bg-background"
        >
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background transition duration-300 group-hover:border-violet-500/50 group-hover:text-violet-500"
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

<style scoped>
.landing-grid {
  background-image:
    linear-gradient(to right, var(--border) 1px, transparent 1px),
    linear-gradient(to bottom, var(--border) 1px, transparent 1px);
  background-size: 48px 48px;
}

@media (prefers-reduced-motion: no-preference) {
  .landing-dropped {
    animation: landing-drop 5s ease-in-out infinite;
  }
  .landing-dropped .landing-title {
    animation: landing-strike 5s ease-in-out infinite;
    animation-delay: inherit;
  }
  .landing-kept {
    animation: landing-keep 5s ease-in-out infinite;
  }

  /* Scroll-driven reveal; browsers without view timelines just show the content. */
  @supports (animation-timeline: view()) {
    .landing-reveal {
      animation: landing-reveal linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 40%;
    }
  }
}

@keyframes landing-drop {
  0%,
  25% {
    opacity: 1;
  }
  40%,
  85% {
    opacity: 0.35;
  }
  100% {
    opacity: 1;
  }
}
@keyframes landing-strike {
  0%,
  25% {
    text-decoration-color: transparent;
  }
  40%,
  85% {
    text-decoration: line-through;
    text-decoration-color: currentColor;
  }
  100% {
    text-decoration-color: transparent;
  }
}
@keyframes landing-keep {
  0%,
  25% {
    background: transparent;
  }
  40%,
  85% {
    background: color-mix(in oklch, var(--color-violet-500) 10%, transparent);
  }
  100% {
    background: transparent;
  }
}
@keyframes landing-reveal {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>

<style>
/* Global: used through arbitrary Tailwind animate-[...] utilities. */
@keyframes landing-drift {
  0%,
  100% {
    transform: translate(-50%, 0) scale(1);
  }
  50% {
    transform: translate(-45%, 2rem) scale(1.1);
  }
}
@keyframes landing-shine {
  to {
    background-position: 200% center;
  }
}
</style>
