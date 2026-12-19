<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'

const props = defineProps<{ motion: boolean; intense: boolean; fading: number }>()
const sky = ref<HTMLCanvasElement>()
let frame = 0
let last = 0
let width = 1
let height = 1
let context: CanvasRenderingContext2D | null = null
let seed = 5238
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const lights = Array.from({ length: 220 }, () => ({
  x: random(), y: random() * 0.86, size: Math.pow(random(), 4) * 1.4 + 0.32,
  tint: random() > 0.72 ? '#ffe6af' : '#c6e0ff', phase: 2 * Math.PI * random(), rate: random() * 1.2 + 0.4,
}))
function paint(now: number) {
  if (!context) return
  const c = context
  if (props.motion && !document.hidden) frame = requestAnimationFrame(paint)
  if (now && now - last < 1000 / 26) return
  last = now
  const seconds = now / 1000
  c.clearRect(0, 0, width, height)
  const count = Math.min(lights.length, Math.round(width * height / 6200))
  for (let i = 0; i < count; i++) {
    const p = lights[i]
    const ang = seconds * p.rate + p.phase
    const x = p.x * width + Math.sin(ang / 3) * 3
    const y = p.y * height + Math.cos(ang / 6) * 3
    c.fillStyle = p.tint
    c.globalAlpha = (0.54 + Math.sin(ang) * 0.35) * (1 - 0.57 * p.y)
    c.beginPath()
    c.arc(x, y, p.size, 0, Math.PI * 2)
    c.fill()
    if (p.size > 1.25) {
      c.globalAlpha *= 0.46
      c.fillRect(x - 0.45, y - 5, 0.9, 10)
      c.fillRect(x - 4, y - 0.45, 8, 0.9)
    }
  }
  if (props.intense || props.fading) {
    for (const p of lights) {
      const t = (seconds * 0.12 + p.x) % 1
      const distance = (props.fading ? 1 - t : t) ** 1.5 * width * 0.67
      const x = width * 0.5 + distance * Math.cos(p.phase)
      const y = height * 0.4 + distance * Math.sin(p.phase)
      c.fillStyle = p.tint
      c.globalAlpha = Math.sin(Math.PI * t) * 0.7
      c.beginPath()
      c.arc(x, y, p.size, 0, Math.PI * 2)
      c.fill()
    }
  }
}
function restart() {
  cancelAnimationFrame(frame)
  last = -100
  paint(props.motion ? performance.now() : 0)
}
function resize() {
  const el = sky.value
  if (!el) return
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  width = el.clientWidth
  height = el.clientHeight
  el.width = width * ratio
  el.height = height * ratio
  context = el.getContext('2d')
  context?.scale(ratio, ratio)
  restart()
}
onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', restart)
})
watch(() => props.motion, restart)
onUnmounted(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', restart)
})
</script>

<template><canvas ref="sky" class="star-field" aria-hidden="true" /></template>
