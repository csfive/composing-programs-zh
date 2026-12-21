<script setup lang="ts">
import { useData, useRoute, withBase } from 'vitepress'
import { computed, nextTick, onMounted, ref } from 'vue'
import { data as buildStars } from '../../data/stars.data'
import { getOppositeEditionTarget } from '../edition-map'

const REPO = 'csfive/composing-programs-zh'
const CACHE_KEY = 'cp-gh-stars-v2'
const CACHE_TTL_MS = 6 * 60 * 60 * 1000

const { isDark, theme } = useData()
const route = useRoute()
const stars = ref<number>(buildStars.stars)
const mobileEditionTarget = computed(() => getOppositeEditionTarget(route.path))

const formattedStars = computed(() =>
  stars.value >= 1000 ? `${(stars.value / 1000).toFixed(1)}k` : stars.value.toLocaleString(),
)

const themeTitle = computed(() =>
  isDark.value
    ? theme.value.lightModeSwitchTitle || '切换到浅色模式'
    : theme.value.darkModeSwitchTitle || '切换到深色模式',
)

function toggleTheme() {
  const canTransition =
    typeof document !== 'undefined' &&
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!canTransition) {
    isDark.value = !isDark.value
    return
  }

  const transition = document.startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()
  })

  void transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'],
        },
        {
          duration: 280,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        },
      )
    })
    .catch(() => {
      // Ignore skipped transitions on rapid repeated clicks
    })
}

async function fetchStars(): Promise<number | null> {
  try {
    const res = await fetch(`https://ungh.cc/repos/${REPO}`)
    if (res.ok) {
      const data = (await res.json()) as { repo?: { stars?: unknown } }
      const count = data.repo?.stars
      if (typeof count === 'number' && count >= 0) return count
    }
  } catch {
    // Fall through to GitHub API
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}`)
    if (res.ok) {
      const data = (await res.json()) as { stargazers_count?: unknown }
      if (typeof data.stargazers_count === 'number' && data.stargazers_count >= 0) {
        return data.stargazers_count
      }
    }
  } catch {
    // Keep build-time stars when offline or rate-limited
  }

  return null
}

onMounted(async () => {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (raw) {
      const cached = JSON.parse(raw) as { count?: unknown; ts?: unknown }
      if (
        typeof cached.count === 'number' &&
        cached.count >= 0 &&
        typeof cached.ts === 'number' &&
        Date.now() - cached.ts < CACHE_TTL_MS
      ) {
        stars.value = cached.count
        return
      }
    }
  } catch {
    // Ignore storage access errors
  }

  const count = await fetchStars()
  if (count !== null) {
    stars.value = count
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({ count, ts: Date.now() }))
    } catch {
      // Ignore storage write errors
    }
  }
})
</script>

<template>
  <div class="cp-nav-actions">
    <a
      class="cp-nav-btn cp-nav-edition"
      :class="`is-${mobileEditionTarget.edition}`"
      :href="withBase(mobileEditionTarget.path)"
      :aria-label="mobileEditionTarget.ariaLabel"
      :title="mobileEditionTarget.ariaLabel"
    >
      {{ mobileEditionTarget.shortLabel }}
    </a>

    <span class="cp-nav-sep" aria-hidden="true" />

    <a
      class="cp-nav-btn cp-nav-github"
      :href="`https://github.com/${REPO}`"
      target="_blank"
      rel="noreferrer"
      aria-label="GitHub"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M10 20.5675C6.57143 21.7248 3.71429 20.5675 2 17" />
        <path
          d="M10 22V18.7579C10 18.1596 10.1839 17.6396 10.4804 17.1699C10.6838 16.8476 10.5445 16.3904 10.1771 16.2894C7.13394 15.4528 5 14.1077 5 9.64606C5 8.48611 5.38005 7.39556 6.04811 6.4464C6.21437 6.21018 6.29749 6.09208 6.31748 5.9851C6.33746 5.87813 6.30272 5.73852 6.23322 5.45932C5.95038 4.32292 5.96871 3.11619 6.39322 2.02823C6.39322 2.02823 7.27042 1.74242 9.26698 2.98969C9.72282 3.27447 9.95075 3.41686 10.1515 3.44871C10.3522 3.48056 10.6206 3.41384 11.1573 3.28041C11.8913 3.09795 12.6476 3 13.5 3C14.3524 3 15.1087 3.09795 15.8427 3.28041C16.3794 3.41384 16.6478 3.48056 16.8485 3.44871C17.0493 3.41686 17.2772 3.27447 17.733 2.98969C19.7296 1.74242 20.6068 2.02823 20.6068 2.02823C21.0313 3.11619 21.0496 4.32292 20.7668 5.45932C20.6973 5.73852 20.6625 5.87813 20.6825 5.9851C20.7025 6.09207 20.7856 6.21019 20.9519 6.4464C21.6199 7.39556 22 8.48611 22 9.64606C22 14.1077 19.8661 15.4528 16.8229 16.2894C16.4555 16.3904 16.3162 16.8476 16.5196 17.1699C16.8161 17.6396 17 18.1596 17 18.7579V22"
        />
      </svg>
      <span class="cp-nav-stars">{{ formattedStars }}</span>
    </a>

    <button
      type="button"
      class="cp-nav-btn cp-nav-theme"
      :class="{ 'is-dark': isDark }"
      :title="themeTitle"
      :aria-label="theme.darkModeSwitchLabel || 'Toggle theme'"
      :aria-pressed="isDark"
      @click="toggleTheme"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path
          d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z"
        />
        <path d="M5 20L19 5" />
        <path d="M16 9L22 13.8528M12.4128 12.4059L19.3601 18.3634M8 15.6672L15 21.5" />
      </svg>
    </button>
  </div>
</template>
