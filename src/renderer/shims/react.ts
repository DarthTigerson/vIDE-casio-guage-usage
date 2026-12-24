// Use the same React instance as the vIDE renderer.
export const { useState } = (globalThis as any).__videShared.react
