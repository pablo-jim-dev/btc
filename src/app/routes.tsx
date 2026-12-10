import { Navigate, type RouteObject } from 'react-router'
import { MobileOnly } from './MobileOnly'
import { RouteError } from './RouteError'
import { RouteFallback } from './RouteFallback'

const mobileScreens: RouteObject[] = [
  {
    path: '/',
    lazy: async () => {
      const { RegisterScreen } = await import('@/features/registration/RegisterScreen')
      return { Component: RegisterScreen }
    },
  },
  {
    path: '/play',
    lazy: async () => {
      const { PlayScreen } = await import('@/features/game/PlayScreen')
      return { Component: PlayScreen }
    },
  },
  {
    path: '/done',
    lazy: async () => {
      const { DoneScreen } = await import('@/features/game/DoneScreen')
      return { Component: DoneScreen }
    },
  },
]

const screens: RouteObject[] = [
  { element: <MobileOnly />, children: mobileScreens },
  {
    path: '/display',
    lazy: async () => {
      const { DisplayScreen } = await import('@/features/display/DisplayScreen')
      return { Component: DisplayScreen }
    },
  },
  {
    path: '/admin',
    lazy: async () => {
      const { AdminScreen } = await import('@/features/admin/AdminScreen')
      return { Component: AdminScreen }
    },
  },
]

// La condición va pegada al `import()` para que el build de producción lo elimine.
const devScreens: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/dev/pinata',
        lazy: async () => {
          const { PinataLabScreen } = await import('@/features/pinata/PinataLabScreen')
          return { Component: PinataLabScreen }
        },
      },
    ]
  : []

export const routes: RouteObject[] = [
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: <RouteFallback />,
    children: [...screens, ...devScreens, { path: '*', element: <Navigate to='/' replace /> }],
  },
]
