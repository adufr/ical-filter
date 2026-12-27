<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3'
import { CopyPlus, Filter, Lock, Pencil, Replace } from '@lucide/vue'
import { computed } from 'vue'
import type { ReplaceRule, Rule } from '#calendar_types'
import CalendarPreview from '~/components/calendar_preview.vue'
import SubscribeLinks from '~/components/subscribe_links.vue'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'
import { describeReplacement, describeRule, sourceColor } from '~/utils/calendars'

const props = defineProps<{
  calendar: {
    id: string
    name: string
    sources: { url: string | null; timezone: string | null }[]
    rules: Rule[]
    replacements: ReplaceRule[]
    updatedAt: string | null
  }
}>()

const { keyFor } = useOwnedCalendars()
const editKey = computed(() => keyFor(props.calendar.id))
const updated = props.calendar.updatedAt
  ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
      new Date(props.calendar.updatedAt)
    )
  : null
</script>

<template>
  <Head :title="calendar.name" />

  <div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="mb-1 font-mono text-xs text-muted-foreground">
          /c/{{ calendar.id }}<template v-if="updated"> · updated {{ updated }}</template>
        </p>
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{{ calendar.name }}</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button v-if="editKey" variant="secondary" as-child>
          <Link :href="`/c/${calendar.id}/edit?key=${editKey}`"><Pencil /> Edit</Link>
        </Button>
        <Button variant="outline" as-child>
          <Link :href="`/calendars/new?from=${calendar.id}`"><CopyPlus /> Duplicate and edit</Link>
        </Button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Subscribe</CardTitle>
            <CardDescription
              >Your calendar app will keep it in sync with
              {{ calendar.sources.length > 1 ? 'every source' : 'the source' }}.</CardDescription
            >
          </CardHeader>
          <CardContent>
            <SubscribeLinks :id="calendar.id" :name="calendar.name" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How it's made</CardTitle>
          </CardHeader>
          <CardContent>
            <dl class="space-y-4 text-sm">
              <div>
                <dt class="mb-1 font-medium">
                  {{
                    calendar.sources.length > 1
                      ? `Merges ${calendar.sources.length} calendars`
                      : 'Source'
                  }}
                </dt>
                <dd>
                  <ul class="space-y-2">
                    <li
                      v-for="(source, index) in calendar.sources"
                      :key="index"
                      class="flex gap-2 text-muted-foreground"
                    >
                      <span
                        v-if="calendar.sources.length > 1"
                        class="mt-1.5 size-2 shrink-0 rounded-full"
                        :class="sourceColor(index)"
                      />
                      <div class="min-w-0">
                        <p v-if="source.url" class="font-mono text-xs leading-5 break-all">
                          {{ source.url }}
                        </p>
                        <p v-else class="flex items-center gap-1">
                          <Lock class="size-4" /> Kept private by the owner
                        </p>
                        <p v-if="source.timezone" class="text-xs">
                          {{ source.timezone }} when an event has no timezone
                        </p>
                      </div>
                    </li>
                  </ul>
                </dd>
              </div>
              <div>
                <dt class="mb-1 font-medium">Keeps events where (any of)</dt>
                <dd v-if="calendar.rules.length === 0" class="text-muted-foreground">
                  Every event is kept.
                </dd>
                <dd v-else>
                  <ul class="space-y-1">
                    <li v-for="(rule, index) in calendar.rules" :key="index" class="flex gap-2">
                      <Filter class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span>{{ describeRule(rule) }}</span>
                      <Badge v-if="rule.cs" variant="secondary">Aa</Badge>
                    </li>
                  </ul>
                </dd>
              </div>
              <div v-if="calendar.replacements.length > 0">
                <dt class="mb-1 font-medium">Renames</dt>
                <dd>
                  <ul class="space-y-1">
                    <li
                      v-for="(replacement, index) in calendar.replacements"
                      :key="index"
                      class="flex gap-2"
                    >
                      <Replace class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      <span>{{ describeReplacement(replacement) }}</span>
                    </li>
                  </ul>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <aside class="lg:sticky lg:top-24 lg:self-start">
        <CalendarPreview
          :request="{ id: calendar.id }"
          :rows="calendar.sources.map((_, index) => index)"
        />
      </aside>
    </div>

    <p class="mt-10 text-center text-sm text-muted-foreground">
      Want your own filtered calendar?
      <Link
        href="/calendars/new"
        class="font-medium text-foreground underline-offset-4 hover:underline"
      >
        Create one
      </Link>
      — free, no account.
    </p>
  </div>
</template>
