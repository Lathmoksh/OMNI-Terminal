'use client'

import * as React from 'react'
import {
  ThemeProvider as NextThemesProvider,
  type ThemeProviderProps,
} from 'next-themes'

export function ThemeProvider({ children, ...props }: Omit<ThemeProviderProps, 'attribute'> & { attribute?: ThemeProviderProps['attribute'] }) {
  return (
    <NextThemesProvider attribute={props.attribute ?? ('class' as const)} {...props}>
      {children}
    </NextThemesProvider>
  )
}
