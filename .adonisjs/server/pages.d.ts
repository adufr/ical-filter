import '@adonisjs/inertia/types'

import type { VNodeProps, AllowedComponentProps, ComponentInstance } from 'vue'

type ExtractProps<T> = Omit<
  ComponentInstance<T>['$props'],
  keyof VNodeProps | keyof AllowedComponentProps
>

declare module '@adonisjs/inertia/types' {
  export interface InertiaPages {
    'calendars/form': ExtractProps<(typeof import('../../inertia/pages/calendars/form.vue'))['default']>
    'calendars/index': ExtractProps<(typeof import('../../inertia/pages/calendars/index.vue'))['default']>
    'calendars/show': ExtractProps<(typeof import('../../inertia/pages/calendars/show.vue'))['default']>
    'errors/not_found': ExtractProps<(typeof import('../../inertia/pages/errors/not_found.vue'))['default']>
    'errors/server_error': ExtractProps<(typeof import('../../inertia/pages/errors/server_error.vue'))['default']>
    'landing': ExtractProps<(typeof import('../../inertia/pages/landing.vue'))['default']>
  }
}
