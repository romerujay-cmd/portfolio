import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Canvas, useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { MathUtils } from 'three'
import './App.css'

gsap.registerPlugin(ScrollTrigger)

/* ---------- DATA ---------- */

// Build Unsplash URLs from a photo id + width (small for 3D, large for previews)
const unsplash = (id, w = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=85`

const photographs = [
  { number: '01', title: 'Quiet moments', category: 'PHOTOGRAPHY', id: 'photo-1470770841072-f978cf4d019e' },
  { number: '02', title: 'Between shadows', category: 'VISUAL STUDY', id: 'photo-1519608487953-e999c86e7455' },
  { number: '03', title: 'The in-between', category: 'PHOTOGRAPHY', id: 'photo-1518837695005-2083093ee35b' },
].map((p) => ({ ...p, image: unsplash(p.id, 1800) }))

const videos = [
  { number: '01', title: 'A moving perspective', category: 'CINEMATIC EDIT', id: 'photo-1485846234645-a62644f84728' },
  { number: '02', title: 'Chasing light', category: 'VISUAL EXPERIMENT', id: 'photo-1470252649378-9c29740c9fa8' },
].map((v) => ({ ...v, image: unsplash(v.id, 1600) }))

// [photo id, position, rotation, scale]
const gallerySpec = [
  [photographs[0].id, [0, 0.25, 0], 0, 1.35],
  [photographs[1].id, [-4.5, 1.4, -1.8], 0.12, 0.65],
  [photographs[2].id, [4.5, 1.2, -2], -0.12, 0.7],
  [videos[0].id, [-5.2, -1.5, -3], 0.1, 0.55],
  [videos[1].id, [5.1, -1.4, -3], -0.1, 0.6],
  ['photo-1500530855697-b586d89ba3ee', [-2.8, 2.5, -3.5], 0.15, 0.55],
  ['photo-1501785888041-af3ef285b470', [2.7, 2.5, -3.5], -0.1, 0.55],
  ['photo-1464822759023-fed622ff2c3b', [-6.2, 0.1, -5], 0.18, 0.45],
  ['photo-1500534623283-312aade485b7', [6.2, 0.2, -5], -0.15, 0.45],
  ['photo-1506905925346-21bda4d32df4', [-3.8, -2.5, -4], -0.1, 0.5],
  ['photo-1441974231531-c6227db76b6e', [3.8, -2.5, -4], 0.12, 0.5],
  ['photo-1472214103451-9374bd1c798e', [0, 3.3, -5], 0, 0.42],
].map(([id, position, rotation, scale]) => ({
  image: unsplash(id, 1000), // 3D textures stay small for performance
  position,
  rotation,
  scale,
}))

// Preload every texture so the gallery doesn't pop in piece by piece
gallerySpec.forEach((a) => useTexture.preload(a.image))

/* ---------- 3D ---------- */

function FloatingArtwork({ image, position, rotation = 0, scale = 1 }) {
  const texture = useTexture(image)
  const frame = useRef()
  const backing = useRef()
  const photo = useRef()
  const [hovered, setHovered] = useState(false)

  // Keep each photo's real aspect ratio instead of stretching it
  const { width, height } = texture.image
  const h = 1.42
  const w = Math.min(h * (width / height), 2.4)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : ''
    return () => {
      document.body.style.cursor = ''
    }
  }, [hovered])

  useFrame((state, delta) => {
    const g = frame.current
    if (!g) return
    const t = state.clock.elapsedTime

    g.rotation.y = rotation + Math.sin(t * 0.6 + position[0]) * 0.12
    g.rotation.x = Math.sin(t * 0.4 + position[1]) * 0.06
    g.position.y = position[1] + Math.sin(t * 0.5 + position[0]) * 0.08

    const target = hovered ? scale * 1.13 : scale
    g.scale.setScalar(MathUtils.lerp(g.scale.x, target, delta * 5))

    // fade in once loaded, and ease the glow instead of switching it instantly
    const fade = MathUtils.lerp(photo.current.material.opacity, 1, delta * 2)
    photo.current.material.opacity = fade
    backing.current.material.opacity = fade
    backing.current.material.emissiveIntensity = MathUtils.lerp(
      backing.current.material.emissiveIntensity,
      hovered ? 1.2 : 0.35,
      delta * 6
    )
  })

  return (
    <group
      ref={frame}
      position={position}
      scale={scale}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <mesh ref={backing} position={[0, 0, -0.035]}>
        <planeGeometry args={[w + 0.08, h + 0.08]} />
        <meshStandardMaterial
          color="#8edcff"
          emissive="#168bc5"
          emissiveIntensity={0.35}
          transparent
          opacity={0}
          metalness={0.8}
          roughness={0.25}
        />
      </mesh>

      <mesh ref={photo}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial map={texture} toneMapped={false} transparent opacity={0} />
      </mesh>
    </group>
  )
}

// Camera drifts gently toward the pointer
function CameraRig({ progress }) {
  useFrame((state, delta) => {
    const { camera, pointer } = state
    camera.position.x = MathUtils.damp(camera.position.x, pointer.x * 0.4, 2, delta)
    camera.position.y = MathUtils.damp(camera.position.y, pointer.y * 0.2, 2, delta)
    // dive toward the gallery as the hero scrolls away
    camera.position.z = MathUtils.damp(camera.position.z, 8 - progress.current * 3.5, 3, delta)
    camera.lookAt(0, 0, 0)
  })
  return null
}

function GalleryScene({ progress }) {
  return (
    <>
      <ambientLight intensity={0.65} />
      <pointLight position={[0, 4, 5]} intensity={1.5} />
      <pointLight position={[-6, 1, -2]} intensity={1.2} color="#a7b5c8" />
      <pointLight position={[6, 1, -2]} intensity={1.2} color="#a7b5c8" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.8, -2]}>
        <planeGeometry args={[35, 35]} />
        <meshStandardMaterial color="#08090b" roughness={0.35} metalness={0.65} />
      </mesh>

      <CameraRig progress={progress} />

      <Suspense fallback={null}>
        {gallerySpec.map((art) => (
          <FloatingArtwork key={art.image} {...art} />
        ))}
      </Suspense>
    </>
  )
}

/* ---------- APP ---------- */

function App() {
  const [selected, setSelected] = useState(null)
  const [heroVisible, setHeroVisible] = useState(true)

  const rootRef = useRef(null)
  const heroRef = useRef(null)
  const heroProgress = useRef(0)
  const progressRef = useRef(null)

  // Scroll progress bar: driven by GSAP (no React re-render on every scroll tick)
  useLayoutEffect(() => {
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        gsap.set(progressRef.current, { scaleX: self.progress })
      },
    })
    return () => trigger.kill()
  }, [])

  // Pause the WebGL loop when the hero is off-screen (saves battery/GPU)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setHeroVisible(entry.isIntersecting),
      { threshold: 0 }
    )
    if (heroRef.current) observer.observe(heroRef.current)
    return () => observer.disconnect()
  }, [])

  // Preview modal: Escape to close + lock page scroll
  useEffect(() => {
    if (!selected) return
    const onKey = (e) => e.key === 'Escape' && setSelected(null)
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [selected])

  // Scroll animations
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const context = gsap.context(() => {
      const media = gsap.matchMedia()

      media.add('(min-width: 651px)', () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: '.hero',
              start: 'top top',
              end: '+=70%',
              scrub: 0.6,
              pin: true,
              pinSpacing: false, // the next section scrolls over the pinned hero
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                heroProgress.current = self.progress
              },
              // once covered, hide the hero so it can't peek out below
              onLeave: () => gsap.set('.hero', { autoAlpha: 0 }),
              onEnterBack: () => gsap.set('.hero', { autoAlpha: 1 }),
            },
          })
          .to('.hero-copy', { y: -130, opacity: 0, scale: 0.92, ease: 'none' }, 0)
          .to('.hero-scene', { scale: 1.1, opacity: 0.25, ease: 'none' }, 0)
          .to('.hero-index', { opacity: 0, y: 30, ease: 'none' }, 0)
      })

      media.add('(max-width: 650px)', () => {
        gsap.to('.hero-scene', {
          scale: 1.15,
          opacity: 0.35,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 1,
          },
        })
      })

      // One reusable reveal helper instead of five copy-pasted tweens
      const reveal = (targets, trigger, from = {}, to = {}, start = 'top 85%') =>
        gsap.fromTo(
          targets,
          { opacity: 0, y: 80, ...from },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            rotateX: 0,
            duration: 1.1,
            ease: 'power3.out',
            ...to,
            scrollTrigger: { trigger, start, toggleActions: 'play none none none' },
          }
        )

      reveal('.intro > *', '.intro', {}, { stagger: 0.15 }, 'top 75%')

      gsap.utils.toArray('.section-heading').forEach((heading) =>
        reveal(heading, heading, { y: 60 })
      )

      reveal('.photo-card', '.photo-grid', { y: 110, rotateX: 8, scale: 0.94, transformPerspective: 900 }, { stagger: 0.2 }, 'top 78%')
      reveal('.film-card', '.film-grid', { y: 100, scale: 0.94 }, { stagger: 0.25 }, 'top 80%')
      reveal('.closing', '.closing', { y: 100, scale: 0.96 }, { duration: 1.2 }, 'top 75%')
    }, rootRef)

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      window.removeEventListener('load', refresh)
      context.revert()
      gsap.set('.hero', { clearProps: 'visibility,opacity' })
    }
  }, [])

  return (
    <main className="archive" ref={rootRef}>
      {/* SCROLL PROGRESS */}
      <div className="scroll-progress" aria-hidden="true">
        <div
          ref={progressRef}
          className="scroll-progress-fill"
          style={{ width: '100%', transform: 'scaleX(0)', transformOrigin: 'left' }}
        />
      </div>

      {/* HEADER */}
      <header className="topline">
        <a href="#top" className="wordmark">
          ROMIL JAY<span>.</span>
        </a>
        <span className="topline-note">INDEPENDENT VISUAL ARCHIVE</span>
        <span className="topline-year">EST. 2026</span>
      </header>

      {/* HERO / 3D WORLD */}
      <section className="hero" id="top" ref={heroRef}>
        <div className="hero-scene" aria-hidden="true">
          <Canvas
            camera={{ position: [0, 0, 8], fov: 45 }}
            dpr={[1, 1.5]}
            frameloop={heroVisible ? 'always' : 'never'}
            gl={{ antialias: true, alpha: true }}
          >
            <GalleryScene progress={heroProgress} />
          </Canvas>
        </div>

        <div className="hero-copy reveal">
          <p className="eyebrow">
            <span className="status-dot" />
            PHOTOGRAPHY / FILM / EXPERIMENTS
          </p>

          <h1>
            Seeing the world
            <br />
            <em>in frames.</em>
          </h1>

          <p className="hero-description">
            A personal collection of images, moving stories, and moments worth keeping.
          </p>

          <a href="#work" className="explore-button">
            EXPLORE THE ARCHIVE
            <span>↗</span>
          </a>
        </div>

        <div className="hero-index">
          <span>01 — 04</span>
          <span>AN INTERACTIVE VISUAL EXPERIENCE</span>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="intro reveal" id="work">
        <div className="intro-label">THE CREATIVE SPACE / 001</div>
        <p className="eyebrow">A LITTLE BIT OF EVERYTHING</p>

        <h2>
          Not everything needs
          <br />
          <em>to be explained.</em>
        </h2>

        <div className="intro-bottom">
          <p>
            Some things are better seen, felt, and remembered. This is where I keep the
            things I create.
          </p>
          <span>VISUAL ARCHIVE — 2026</span>
        </div>
      </section>

      {/* PHOTOGRAPHY */}
      <section className="photo-section">
        <div className="section-heading reveal">
          <div>
            <p className="eyebrow">01 / STILL IMAGES</p>
            <h2>
              Captured <em>moments.</em>
            </h2>
          </div>
          <span className="section-count">SELECTED FRAMES — {String(photographs.length).padStart(2, '0')}</span>
        </div>

        <div className="photo-grid">
          {photographs.map((photo) => (
            <article className="photo-card reveal" key={photo.number}>
              <button
                className="media-frame"
                onClick={() => setSelected(photo)}
                aria-label={`Open ${photo.title}`}
              >
                <img src={photo.image} alt={photo.title} loading="lazy" decoding="async" />
                <span className="image-action">VIEW FRAME ↗</span>
              </button>

              <div className="work-meta">
                <span>
                  {photo.number} — {photo.category}
                </span>
                <h3>{photo.title}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* FILM */}
      <section className="film-section">
        <div className="section-heading reveal">
          <div>
            <p className="eyebrow">02 / MOVING IMAGES</p>
            <h2>
              Motion has <em>meaning.</em>
            </h2>
          </div>
          <span className="section-count">VIDEO STUDIES — {String(videos.length).padStart(2, '0')}</span>
        </div>

        <div className="film-grid">
          {videos.map((video) => (
            <article className="film-card reveal" key={video.number}>
              <button
                className="film-image"
                onClick={() => setSelected(video)}
                aria-label={`Open ${video.title} preview`}
              >
                <img src={video.image} alt={video.title} loading="lazy" decoding="async" />
                <span className="film-number">FILM {video.number}</span>
                <span className="play-indicator">↗</span>
              </button>

              <div className="work-meta">
                <span>{video.category}</span>
                <h3>{video.title}</h3>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section className="closing reveal">
        <p className="eyebrow">END OF THIS COLLECTION</p>

        <h2>
          More stories.
          <br />
          <em>Still unfolding.</em>
        </h2>

        {/* TODO: replace with your real email */}
        <a className="contact-link" href="mailto:your-email@example.com">
          HAVE A PROJECT IN MIND? GET IN TOUCH ↗
        </a>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <span>ROMIL JAY © 2026</span>
        <span>INDEPENDENT VISUAL ARCHIVE</span>
        <a href="#top">BACK TO THE BEGINNING ↑</a>
      </footer>

      {/* IMAGE PREVIEW */}
      {selected && (
        <div
          className="preview-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <div className="preview-content" onClick={(e) => e.stopPropagation()}>
            <div className="preview-header">
              <div>
                <span>{selected.category}</span>
                <h3>{selected.title}</h3>
              </div>

              <button
                className="preview-close"
                onClick={() => setSelected(null)}
                aria-label="Close preview"
                autoFocus
              >
                ✕
              </button>
            </div>

            <img src={selected.image} alt={selected.title} />
            <p className="preview-footer">ROMIL JAY — VISUAL ARCHIVE</p>
          </div>
        </div>
      )}
    </main>
  )
}

export default App