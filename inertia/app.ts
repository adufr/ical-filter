import './css/app.css'
import AppRoot from '~/components/app_root.vue'
import Layout from '~/layouts/public.vue'
import { createInertiaApp } from '@inertiajs/vue3'
import ui from '@nuxt/ui/vue-plugin'
import { createApp, type DefineComponent, h } from 'vue'
import { resolvePageComponent } from '@adonisjs/inertia/helpers'

const appName = import.meta.env.VITE_APP_NAME || 'iCalFilter'

createInertiaApp({
  title: (title) => (title ? `${title} - ${appName}` : appName),
  resolve: (name) => {
    return resolvePageComponent(
      `./pages/${name}.vue`,
      import.meta.glob<DefineComponent>('./pages/**/*.vue'),
      Layout
    )
  },
  setup({ el, App, props, plugin }) {
    createApp({
      render: () => h(AppRoot, null, { default: () => h(App, props) }),
    })
      .use(plugin)
      .use(ui)
      .mount(el)
  },
  progress: {
    color: '#10b981',
  },
})
