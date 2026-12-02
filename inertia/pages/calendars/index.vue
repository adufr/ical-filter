<script setup lang="ts">
import { Head } from '@inertiajs/vue3'
import { onMounted, ref, watch } from 'vue'
import type { Rule } from '#calendar_types'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'

interface Summary {
  id: string
  name: string
  rules: Rule[]
  updatedAt: string | null
}

const { owned, v1, importV1 } = useOwnedCalendars()
const calendars = ref<Summary[] | null>(null)
const toast = useToast()

async function load() {
  if (owned.value.length === 0) {
    calendars.value = []
    return
  }
  const ids = owned.value.map((entry) => entry.id).join(',')
  const response = await fetch(`/api/calendars?ids=${encodeURIComponent(ids)}`)
  const found: Summary[] = await response.json()
  // Keep the order the browser remembers (most recent first).
  calendars.value = owned.value
    .map((entry) => found.find((calendar) => calendar.id === entry.id))
    .filter((calendar): calendar is Summary => Boolean(calendar))
}
onMounted(load)
watch(() => owned.value.length, load)

const keyFor = (id: string) => owned.value.find((entry) => entry.id === id)?.key
const importing = ref(false)
async function runImport() {
  importing.value = true
  const count = v1.value.length
  const failed = await importV1()
  importing.value = false
  toast.add({
    title: `Imported ${count - failed} calendar${count - failed === 1 ? '' : 's'}`,
    description: failed ? `${failed} could not be imported (invalid URL or rules).` : undefined,
    color: failed ? 'warning' : 'success',
  })
}
const updatedFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
</script>

<template>
  <Head title="My calendars" />

  <UContainer class="py-8 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">My calendars</h1>
        <p class="text-sm text-muted">
          Calendars you created in this browser. Open an edit link to add one from elsewhere.
        </p>
      </div>
      <UButton to="/calendars/new" icon="i-lucide-plus" label="New calendar" />
    </div>

    <UAlert
      v-if="v1.length > 0"
      class="mb-6"
      color="info"
      variant="subtle"
      icon="i-lucide-history"
      :title="`${v1.length} calendar${v1.length === 1 ? '' : 's'} from the previous version`"
      description="Import them to get short links you can share. Your existing subscription links keep working either way."
    >
      <template #actions>
        <UButton :loading="importing" label="Import" @click="runImport" />
        <UButton color="neutral" variant="ghost" label="Discard" @click="v1 = []" />
      </template>
    </UAlert>

    <div v-if="calendars === null" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <USkeleton v-for="index in 3" :key="index" class="h-28" />
    </div>

    <UEmpty
      v-else-if="calendars.length === 0"
      icon="i-lucide-calendar-plus"
      title="No calendars yet"
      description="Create a filtered calendar from any iCalendar link."
      :actions="[{ label: 'Create a calendar', icon: 'i-lucide-plus', to: '/calendars/new' }]"
    />

    <ul v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="calendar in calendars" :key="calendar.id">
        <UCard class="h-full">
          <div class="flex items-start justify-between gap-2">
            <ULink :to="`/c/${calendar.id}`" class="min-w-0">
              <h2 class="truncate font-semibold text-highlighted hover:underline">
                {{ calendar.name }}
              </h2>
              <p class="text-xs text-muted">
                {{ calendar.rules.length }} rule{{ calendar.rules.length === 1 ? '' : 's' }}
                <template v-if="calendar.updatedAt">
                  · updated {{ updatedFormat.format(new Date(calendar.updatedAt)) }}
                </template>
              </p>
            </ULink>
            <UButton
              :to="`/c/${calendar.id}/edit?key=${keyFor(calendar.id)}`"
              icon="i-lucide-pencil"
              color="neutral"
              variant="ghost"
              :aria-label="`Edit ${calendar.name}`"
            />
          </div>
        </UCard>
      </li>
    </ul>
  </UContainer>
</template>
