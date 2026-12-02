<script setup lang="ts">
import { onUnmounted, watch } from 'vue'
import { router, usePage } from '@inertiajs/vue3'

const page = usePage()
const toast = useToast()

// Replace Inertia's default error modal (raw HTML in an iframe) with a toast.
const showGenericError = () => {
  toast.add({ title: 'Something went wrong, please try again.', color: 'error' })
  return false
}
const removeListeners = [
  router.on('httpException', showGenericError),
  router.on('networkError', showGenericError),
]
onUnmounted(() => removeListeners.forEach((remove) => remove()))

watch(
  () => page.flash,
  (value) => {
    const messages = (value ?? {}) as { error?: string; success?: string }
    if (messages.error) toast.add({ title: messages.error, color: 'error' })
    if (messages.success) toast.add({ title: messages.success, color: 'success' })
  },
  { immediate: true }
)
</script>

<template>
  <UApp>
    <slot />
  </UApp>
</template>
