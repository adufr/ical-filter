<script setup lang="ts">
import { Head } from '@inertiajs/vue3'
import { computed } from 'vue'
import type { ReplaceRule, Rule } from '#calendar_types'
import CalendarPreview from '~/components/calendar_preview.vue'
import SubscribeLinks from '~/components/subscribe_links.vue'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'
import { describeReplacement, describeRule } from '~/utils/calendars'

const props = defineProps<{
  calendar: {
    id: string
    name: string
    timezone: string | null
    rules: Rule[]
    replacements: ReplaceRule[]
    sourceUrl: string | null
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

  <UContainer class="py-8 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="mb-1 font-mono text-xs text-muted">
          /c/{{ calendar.id }}<template v-if="updated"> · updated {{ updated }}</template>
        </p>
        <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">{{ calendar.name }}</h1>
      </div>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-if="editKey"
          :to="`/c/${calendar.id}/edit?key=${editKey}`"
          icon="i-lucide-pencil"
          color="neutral"
          variant="subtle"
          label="Edit"
        />
        <UButton
          :to="`/calendars/new?from=${calendar.id}`"
          icon="i-lucide-copy-plus"
          color="neutral"
          variant="outline"
          label="Duplicate and edit"
        />
      </div>
    </div>

    <div class="grid gap-8 lg:grid-cols-2">
      <div class="space-y-6">
        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">Subscribe</h2>
            <p class="text-sm text-muted">
              Your calendar app will keep it in sync with the source.
            </p>
          </template>
          <SubscribeLinks :id="calendar.id" :name="calendar.name" />
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">How it's filtered</h2>
          </template>
          <dl class="space-y-4 text-sm">
            <div>
              <dt class="mb-1 font-medium text-highlighted">Source</dt>
              <dd v-if="calendar.sourceUrl" class="font-mono text-xs break-all text-muted">
                {{ calendar.sourceUrl }}
              </dd>
              <dd v-else class="flex items-center gap-1 text-muted">
                <UIcon name="i-lucide-lock" /> Kept private by the owner
              </dd>
            </div>
            <div>
              <dt class="mb-1 font-medium text-highlighted">Keeps events where (any of)</dt>
              <dd v-if="calendar.rules.length === 0" class="text-muted">Every event is kept.</dd>
              <dd v-else>
                <ul class="space-y-1">
                  <li v-for="(rule, index) in calendar.rules" :key="index" class="flex gap-2">
                    <UIcon name="i-lucide-filter" class="mt-0.5 shrink-0 text-primary" />
                    <span>{{ describeRule(rule) }}</span>
                    <UBadge v-if="rule.cs" size="sm" color="neutral" variant="subtle">Aa</UBadge>
                  </li>
                </ul>
              </dd>
            </div>
            <div v-if="calendar.replacements.length > 0">
              <dt class="mb-1 font-medium text-highlighted">Renames</dt>
              <dd>
                <ul class="space-y-1">
                  <li
                    v-for="(replacement, index) in calendar.replacements"
                    :key="index"
                    class="flex gap-2"
                  >
                    <UIcon name="i-lucide-replace" class="mt-0.5 shrink-0 text-primary" />
                    <span>{{ describeReplacement(replacement) }}</span>
                  </li>
                </ul>
              </dd>
            </div>
            <div v-if="calendar.timezone">
              <dt class="mb-1 font-medium text-highlighted">Fallback timezone</dt>
              <dd class="text-muted">{{ calendar.timezone }}</dd>
            </div>
          </dl>
        </UCard>
      </div>

      <aside class="lg:sticky lg:top-24 lg:self-start">
        <CalendarPreview :request="{ id: calendar.id }" />
      </aside>
    </div>

    <p class="mt-10 text-center text-sm text-muted">
      Want your own filtered calendar?
      <ULink to="/calendars/new" class="font-medium text-primary hover:underline">Create one</ULink>
      — free, no account.
    </p>
  </UContainer>
</template>
