<template>
  <p class="flex items-center gap-2 text-lg font-semibold tracking-tight">
    <!-- Same artwork as favicon.ico. Bound so Vite leaves it to Adonis static; the white tile keeps the navy outline visible in dark mode. -->
    <img :src="'/logo.png'" alt="" class="size-7 rounded-md dark:bg-white dark:p-0.5" />
    <span>iCalFilter</span>
  </p>
</template>
