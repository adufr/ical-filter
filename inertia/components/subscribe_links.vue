<script setup lang="ts">
import { computed } from 'vue'
import { calendarLinks } from '~/utils/calendars'

const props = defineProps<{ id: string; name: string }>()
const links = computed(() => calendarLinks(props.id, props.name))
const toast = useToast()

async function copy(text: string, what: string) {
  await navigator.clipboard.writeText(text)
  toast.add({ title: `${what} copied`, color: 'success', icon: 'i-lucide-clipboard-check' })
}
</script>

<template>
  <div class="space-y-3">
    <UFieldGroup class="w-full">
      <UInput :model-value="links.feed" readonly class="flex-1" aria-label="Feed URL" />
      <UButton
        icon="i-lucide-copy"
        color="neutral"
        variant="subtle"
        label="Copy"
        @click="copy(links.feed, 'Feed URL')"
      />
    </UFieldGroup>
    <div class="flex flex-wrap gap-2">
      <UButton
        :to="links.google"
        target="_blank"
        icon="i-simple-icons-googlecalendar"
        color="neutral"
        variant="outline"
        label="Google Calendar"
      />
      <UButton
        :to="links.webcal"
        icon="i-simple-icons-apple"
        color="neutral"
        variant="outline"
        label="Apple Calendar"
      />
      <UButton
        :to="links.outlook"
        target="_blank"
        icon="i-lucide-mail"
        color="neutral"
        variant="outline"
        label="Outlook"
      />
      <UButton
        icon="i-lucide-share-2"
        color="neutral"
        variant="ghost"
        label="Copy share link"
        @click="copy(links.page, 'Share link')"
      />
    </div>
  </div>
</template>
