<script setup lang="ts">
import { Head, router, useForm } from '@inertiajs/vue3'
import { computed, ref, watch } from 'vue'
import { type ReplaceRule, type Rule, ruleFields, ruleTypes } from '#calendar_types'
import CalendarPreview from '~/components/calendar_preview.vue'
import SubscribeLinks from '~/components/subscribe_links.vue'
import { useOwnedCalendars } from '~/composables/use_owned_calendars'
import { fieldOptions, typeOptions } from '~/utils/calendars'

type PublicCalendar = {
  id: string
  updatedAt: string | null
  name: string
  timezone: string | null
  rules: Rule[]
  replacements: ReplaceRule[]
  sourceUrl: string | null
}

const props = defineProps<{
  calendar: (PublicCalendar & { sourceUrl: string; sourcePublic: boolean }) | null
  editKey: string | null
  created: boolean
  duplicateOf: PublicCalendar | null
}>()

const { remember, forget } = useOwnedCalendars()
const source = props.calendar ?? props.duplicateOf

const form = useForm({
  name: props.duplicateOf ? `${props.duplicateOf.name} (copy)` : (source?.name ?? ''),
  url: source?.sourceUrl ?? '',
  timezone: source?.timezone ?? '',
  sourcePublic: props.calendar?.sourcePublic ?? false,
  rules: (source?.rules ?? []).map((rule) => ({ ...rule })),
  replacements: (source?.replacements ?? []).map((replacement) => ({ ...replacement })),
})
// Inertia flattens nested validation errors to keys such as "rules.0.v".
const error = (key: string) => (form.errors as Record<string, string | undefined>)[key]

const title = computed(() =>
  props.calendar
    ? `Edit “${props.calendar.name}”`
    : props.duplicateOf
      ? `Duplicate “${props.duplicateOf.name}”`
      : 'New calendar'
)

const timezones = Intl.supportedValuesOf('timeZone')

const previewRequest = computed(() =>
  /^(https?|webcals?):\/\/.+\..+/i.test(form.url.trim())
    ? {
        url: form.url.trim(),
        timezone: form.timezone,
        rules: form.rules,
        replacements: form.replacements,
      }
    : null
)

function addRule() {
  form.rules.push({ f: ruleFields.summary, t: ruleTypes.contains, cs: false, v: '' })
}
function addReplacement() {
  form.replacements.push({ f: ruleFields.summary, cs: false, from: '', to: '' })
}

function submit() {
  if (props.calendar) {
    form
      .transform((data) => ({ ...data, key: props.editKey }))
      .put(`/c/${props.calendar.id}`, { preserveScroll: true })
  } else {
    form.post('/calendars')
  }
}

const deleteOpen = ref(false)
function destroy() {
  if (!props.calendar) return
  const id = props.calendar.id
  router.delete(`/c/${id}`, {
    data: { key: props.editKey },
    onSuccess: () => forget(id),
  })
}

// Inertia reuses this instance when "new" redirects to "edit", so react to props, not to mount.
// The edit link is the only credential: remember it so "My calendars" finds this one again.
watch(
  () => [props.calendar?.id, props.editKey] as const,
  ([id, key]) => {
    if (id && key) remember(id, key)
  },
  { immediate: true }
)

const savedOpen = ref(false)
watch(
  () => props.created,
  (created) => {
    if (created) savedOpen.value = true
  },
  { immediate: true }
)
const editLink = computed(() =>
  props.calendar && props.editKey
    ? `${window.location.origin}/c/${props.calendar.id}/edit?key=${props.editKey}`
    : ''
)
const toast = useToast()
async function copyEditLink() {
  await navigator.clipboard.writeText(editLink.value)
  toast.add({ title: 'Edit link copied', color: 'success', icon: 'i-lucide-clipboard-check' })
}
</script>

<template>
  <Head :title="title" />

  <UContainer class="py-8 sm:py-12">
    <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <ULink
          :to="calendar ? `/c/${calendar.id}` : '/calendars'"
          class="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-highlighted"
        >
          <UIcon name="i-lucide-arrow-left" />
          {{ calendar ? 'Public page' : 'My calendars' }}
        </ULink>
        <h1 class="text-2xl font-bold text-highlighted sm:text-3xl">{{ title }}</h1>
      </div>
      <div v-if="calendar" class="flex gap-2">
        <UButton
          icon="i-lucide-trash-2"
          color="error"
          variant="ghost"
          label="Delete"
          @click="deleteOpen = true"
        />
      </div>
    </div>

    <div class="grid gap-8 lg:grid-cols-2">
      <form class="space-y-6" @submit.prevent="submit">
        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">Source</h2>
          </template>
          <div class="space-y-4">
            <UFormField label="Name" :error="form.errors.name" required>
              <UInput v-model="form.name" placeholder="Work events only" class="w-full" />
            </UFormField>

            <UAlert
              v-if="duplicateOf && !duplicateOf.sourceUrl"
              color="info"
              variant="subtle"
              icon="i-lucide-lock"
              title="The source of this calendar is private"
              description="The rules were copied. Paste the iCalendar URL you want to apply them to."
            />

            <UFormField
              label="iCalendar URL"
              description="The .ics or webcal:// link of the calendar to filter."
              :error="form.errors.url"
              required
            >
              <UInput
                v-model="form.url"
                type="url"
                inputmode="url"
                placeholder="https://… or webcal://…"
                icon="i-lucide-link"
                class="w-full"
              />
            </UFormField>

            <UFormField
              label="Fallback timezone"
              description="Only used for events whose source gives no timezone."
              :error="form.errors.timezone"
            >
              <USelectMenu
                v-model="form.timezone"
                :items="timezones"
                placeholder="Automatic"
                clear
                virtualize
                class="w-full"
              />
            </UFormField>

            <USwitch
              v-model="form.sourcePublic"
              label="Show the source URL to people I share with"
              description="Off by default: many calendar links contain a private token. When off, others can still subscribe and copy your rules."
            />
          </div>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">Keep events where…</h2>
            <p class="text-sm text-muted">
              An event is kept when it matches <strong>any</strong> rule. No rules keeps everything.
            </p>
          </template>
          <div class="space-y-3">
            <div
              v-for="(rule, index) in form.rules"
              :key="index"
              class="flex flex-wrap items-start gap-2 sm:flex-nowrap"
            >
              <USelect
                v-model="rule.f"
                :items="fieldOptions"
                aria-label="Field"
                class="min-w-0 flex-1 sm:w-32 sm:flex-none"
              />
              <USelect
                v-model="rule.t"
                :items="typeOptions"
                aria-label="Condition"
                class="min-w-0 flex-1 sm:w-40 sm:flex-none"
              />
              <UFormField
                :error="error(`rules.${index}.v`)"
                class="order-last min-w-0 basis-full sm:order-none sm:basis-auto sm:flex-1"
              >
                <UInput
                  v-model="rule.v"
                  :placeholder="rule.t === ruleTypes.regex ? '/^standup/i' : 'Value'"
                  aria-label="Value"
                  class="w-full"
                />
              </UFormField>
              <UTooltip :text="rule.cs ? 'Case sensitive' : 'Case insensitive'">
                <UButton
                  icon="i-lucide-case-sensitive"
                  :color="rule.cs ? 'primary' : 'neutral'"
                  :variant="rule.cs ? 'subtle' : 'ghost'"
                  :aria-pressed="rule.cs"
                  aria-label="Case sensitive"
                  @click="rule.cs = !rule.cs"
                />
              </UTooltip>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                aria-label="Remove rule"
                @click="form.rules.splice(index, 1)"
              />
            </div>
            <UButton
              icon="i-lucide-plus"
              color="neutral"
              variant="subtle"
              label="Add a rule"
              @click="addRule"
            />
          </div>
        </UCard>

        <UCard>
          <template #header>
            <h2 class="font-semibold text-highlighted">Rename text</h2>
            <p class="text-sm text-muted">
              Applied to kept events. Wrap in slashes for a regex: <code>/\[.*?\]\s*/</code>
            </p>
          </template>
          <div class="space-y-3">
            <div
              v-for="(replacement, index) in form.replacements"
              :key="index"
              class="flex flex-wrap items-start gap-2 sm:flex-nowrap"
            >
              <USelect
                v-model="replacement.f"
                :items="fieldOptions"
                aria-label="Field"
                class="min-w-0 flex-1 sm:w-32 sm:flex-none"
              />
              <div
                class="order-last flex min-w-0 basis-full items-center gap-2 sm:order-none sm:basis-auto sm:flex-1"
              >
                <UInput
                  v-model="replacement.from"
                  placeholder="Replace"
                  aria-label="Replace"
                  class="min-w-0 flex-1"
                />
                <UIcon name="i-lucide-arrow-right" class="size-4 shrink-0 text-muted" />
                <UInput
                  v-model="replacement.to"
                  placeholder="With"
                  aria-label="With"
                  class="min-w-0 flex-1"
                />
              </div>
              <UTooltip :text="replacement.cs ? 'Case sensitive' : 'Case insensitive'">
                <UButton
                  icon="i-lucide-case-sensitive"
                  :color="replacement.cs ? 'primary' : 'neutral'"
                  :variant="replacement.cs ? 'subtle' : 'ghost'"
                  :aria-pressed="replacement.cs"
                  aria-label="Case sensitive"
                  @click="replacement.cs = !replacement.cs"
                />
              </UTooltip>
              <UButton
                icon="i-lucide-x"
                color="neutral"
                variant="ghost"
                aria-label="Remove replacement"
                @click="form.replacements.splice(index, 1)"
              />
            </div>
            <UButton
              icon="i-lucide-plus"
              color="neutral"
              variant="subtle"
              label="Add a replacement"
              @click="addReplacement"
            />
          </div>
        </UCard>

        <div
          class="sticky bottom-0 -mx-4 flex justify-end gap-2 border-t border-default bg-default/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border"
        >
          <UButton
            type="submit"
            icon="i-lucide-save"
            size="lg"
            :loading="form.processing"
            :label="calendar ? 'Save changes' : 'Save and get the link'"
          />
        </div>
      </form>

      <aside class="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <CalendarPreview :request="previewRequest" />
        <UCard v-if="calendar">
          <template #header>
            <h2 class="font-semibold text-highlighted">Subscribe</h2>
          </template>
          <SubscribeLinks :id="calendar.id" :name="calendar.name" />
        </UCard>
      </aside>
    </div>
  </UContainer>

  <UModal v-if="calendar" v-model:open="savedOpen" title="Calendar saved">
    <template #body>
      <div class="space-y-6">
        <section class="space-y-2">
          <h3 class="font-medium text-highlighted">Subscribe or share</h3>
          <p class="text-sm text-muted">
            Anyone with the link can subscribe to the filtered feed or copy your rules. Your source
            URL stays private unless you choose otherwise.
          </p>
          <SubscribeLinks :id="calendar.id" :name="calendar.name" />
        </section>
        <UAlert
          color="warning"
          variant="subtle"
          icon="i-lucide-key-round"
          title="Keep your edit link"
          description="There are no accounts: this link is the only way to edit or delete this calendar from another browser. Don't share it."
        >
          <template #actions>
            <UButton
              color="warning"
              variant="solid"
              icon="i-lucide-copy"
              label="Copy edit link"
              @click="copyEditLink"
            />
          </template>
        </UAlert>
      </div>
    </template>
    <template #footer>
      <UButton :to="`/c/${calendar.id}`" variant="ghost" label="View public page" />
      <UButton class="ms-auto" label="Done" @click="savedOpen = false" />
    </template>
  </UModal>

  <UModal v-if="calendar" v-model:open="deleteOpen" title="Delete this calendar?">
    <template #body>
      <p class="text-sm text-muted">
        Everyone subscribed to it will stop receiving events. This can't be undone.
      </p>
    </template>
    <template #footer>
      <UButton color="neutral" variant="ghost" label="Cancel" @click="deleteOpen = false" />
      <UButton class="ms-auto" color="error" label="Delete" @click="destroy" />
    </template>
  </UModal>
</template>
