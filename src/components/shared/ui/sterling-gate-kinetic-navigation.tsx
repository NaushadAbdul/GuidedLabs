'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import {
  BookOpen,
  ClipboardCheck,
  Code2,
  Route,
  ShieldCheck,
  Terminal,
  User,
  X,
} from 'lucide-react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(CustomEase);
}

export interface KineticNavSubItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

export interface KineticNavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
  shapeIndex?: 1 | 2 | 3 | 4 | 5;
  badge?: string;
  children?: KineticNavSubItem[];
}

const DEFAULT_ITEMS: KineticNavItem[] = [
  { label: 'My Learning', href: '/paths', icon: <Route className="h-4 w-4 shrink-0" />, shapeIndex: 1 },
  { label: 'Course Catalog', href: '/courses', icon: <BookOpen className="h-4 w-4 shrink-0" />, shapeIndex: 2 },
  { label: 'Assignments', href: '/assignments', icon: <ClipboardCheck className="h-4 w-4 shrink-0" />, shapeIndex: 3 },
  {
    label: 'Practice Session',
    href: '/practice/dsa',
    icon: <Code2 className="h-4 w-4 shrink-0" />,
    shapeIndex: 4,
    children: [
      { label: 'DSA Practice', href: '/practice/dsa' },
      { label: 'Practice Exercises', href: '/practice/exercises' },
    ],
  },
  { label: 'Coding Playground', href: '/playground', icon: <Terminal className="h-4 w-4 shrink-0" />, shapeIndex: 5 },
  { label: 'My Profile', href: '/profile', icon: <User className="h-4 w-4 shrink-0" />, shapeIndex: 1 },
];

export interface SterlingGateKineticNavigationProps {
  items?: KineticNavItem[];
  headerSlot?: React.ReactNode;
  footerSlot?: React.ReactNode;
  buttonLabel?: string;
  closeLabel?: string;
  buttonClassName?: string;
}

export function SterlingGateKineticNavigation({
  items = DEFAULT_ITEMS,
  headerSlot,
  footerSlot,
  buttonLabel = 'Menu',
  closeLabel = 'Close',
  buttonClassName = '',
}: SterlingGateKineticNavigationProps) {
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const portalRootRef = useRef<HTMLDivElement>(null);
  const hasInteractedRef = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close menu automatically on route transitions
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Ambient shape hover animations inside the portaled menu
  useEffect(() => {
    if (!mounted || !portalRootRef.current) return;

    try {
      if (!gsap.parseEase('main')) {
        CustomEase.create('main', '0.65, 0.01, 0.05, 0.99');
        gsap.defaults({ ease: 'main', duration: 0.7 });
      }
    } catch {
      gsap.defaults({ ease: 'power2.out', duration: 0.7 });
    }

    const cleanups: Array<() => void> = [];
    const ctx = gsap.context(() => {
      const root = portalRootRef.current;
      if (!root) return;

      const menuItems = root.querySelectorAll('.menu-list-item[data-shape]');
      const shapesContainer = root.querySelector('.ambient-background-shapes');

      menuItems.forEach((item) => {
        const shapeIndex = item.getAttribute('data-shape');
        const shape = shapesContainer
          ? shapesContainer.querySelector(`.bg-shape-${shapeIndex}`)
          : null;
        if (!shape) return;

        const shapeEls = shape.querySelectorAll('.shape-element');

        const onEnter = () => {
          if (shapesContainer) {
            shapesContainer
              .querySelectorAll('.bg-shape')
              .forEach((s) => s.classList.remove('active'));
          }
          shape.classList.add('active');

          gsap.fromTo(
            shapeEls,
            { scale: 0.5, opacity: 0, rotation: -10 },
            {
              scale: 1,
              opacity: 1,
              rotation: 0,
              duration: 0.6,
              stagger: 0.08,
              ease: 'back.out(1.7)',
              overwrite: 'auto',
            }
          );
        };

        const onLeave = () => {
          gsap.to(shapeEls, {
            scale: 0.8,
            opacity: 0,
            duration: 0.3,
            ease: 'power2.in',
            onComplete: () => shape.classList.remove('active'),
            overwrite: 'auto',
          });
        };

        item.addEventListener('mouseenter', onEnter);
        item.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          item.removeEventListener('mouseenter', onEnter);
          item.removeEventListener('mouseleave', onLeave);
        });
      });
    }, portalRootRef);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, [mounted, items]);

  // Kinetic Menu Open / Close Timeline (left-docked Amrita Sai sidebar sweep)
  useEffect(() => {
    if (!mounted || !portalRootRef.current) return;

    const btnCtx = gsap.context(() => {
      const btn = buttonRef.current;
      if (!btn || (!hasInteractedRef.current && !isMenuOpen)) return;
      const menuButtonTexts = btn.querySelectorAll('p');
      const menuButtonIcon = btn.querySelector('.menu-button-icon');
      const tlBtn = gsap.timeline();
      if (isMenuOpen) {
        tlBtn.fromTo(menuButtonTexts, { yPercent: 0 }, { yPercent: -100, stagger: 0.1 }, 0);
        if (menuButtonIcon) tlBtn.fromTo(menuButtonIcon, { rotate: 0 }, { rotate: 315 }, 0);
      } else {
        tlBtn.to(menuButtonTexts, { yPercent: 0, duration: 0.3 }, 0);
        if (menuButtonIcon) tlBtn.to(menuButtonIcon, { rotate: 0, duration: 0.3 }, 0);
      }
    }, buttonRef);

    const overlayCtx = gsap.context(() => {
      const root = portalRootRef.current;
      if (!root) return;

      const navWrap = root.querySelector('.nav-overlay-wrapper');
      const menu = root.querySelector('.menu-content');
      const overlay = root.querySelector('.overlay');
      const bgPanels = root.querySelectorAll('.backdrop-layer');
      const menuLinks = root.querySelectorAll('.nav-link');
      const fadeTargets = root.querySelectorAll('[data-menu-fade]');

      if (!navWrap || !menu || !overlay) return;

      if (!hasInteractedRef.current && !isMenuOpen) {
        gsap.set(navWrap, { display: 'none' });
        return;
      }

      const tl = gsap.timeline();

      if (isMenuOpen) {
        navWrap.setAttribute('data-nav', 'open');

        tl.set(navWrap, { display: 'block' })
          .set(menu, { xPercent: 0 }, '<')
          .fromTo(overlay, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 }, '<')
          .fromTo(
            bgPanels,
            { xPercent: -101 },
            { xPercent: 0, stagger: 0.09, duration: 0.5 },
            '<'
          )
          .fromTo(
            menuLinks,
            { yPercent: 120, rotate: 6, autoAlpha: 0 },
            { yPercent: 0, rotate: 0, autoAlpha: 1, stagger: 0.045, duration: 0.45 },
            '<+=0.2'
          );

        if (fadeTargets.length) {
          tl.fromTo(
            fadeTargets,
            { autoAlpha: 0, yPercent: 30 },
            { autoAlpha: 1, yPercent: 0, stagger: 0.04, clearProps: 'all' },
            '<+=0.1'
          );
        }
      } else {
        navWrap.setAttribute('data-nav', 'closed');

        tl.to(overlay, { autoAlpha: 0, duration: 0.3 })
          .to(menu, { xPercent: -105, duration: 0.4 }, '<')
          .set(navWrap, { display: 'none' });
      }
    }, portalRootRef);

    return () => {
      btnCtx.revert();
      overlayCtx.revert();
    };
  }, [mounted, isMenuOpen]);

  // Escape key handling
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMenuOpen) {
        hasInteractedRef.current = true;
        setIsMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isMenuOpen]);

  const toggleMenu = () => {
    hasInteractedRef.current = true;
    setIsMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    hasInteractedRef.current = true;
    setIsMenuOpen(false);
  };

  const overlayContent = (
    <div ref={portalRootRef} className="kinetic-nav-portal">
      <div data-nav="closed" className="nav-overlay-wrapper">
        <div className="overlay" onClick={closeMenu} />
        <nav className="menu-content" aria-label="Kinetic navigation">
          <div className="menu-bg">
            <div className="backdrop-layer first" />
            <div className="backdrop-layer second" />
            <div className="backdrop-layer" />

            {/* Ambient shapes container */}
            <div className="ambient-background-shapes">
              <svg className="bg-shape bg-shape-1" viewBox="0 0 400 400" fill="none">
                <circle className="shape-element" cx="80" cy="120" r="40" fill="rgba(56,189,248,0.16)" />
                <circle className="shape-element" cx="300" cy="80" r="60" fill="rgba(99,102,241,0.14)" />
                <circle className="shape-element" cx="200" cy="300" r="80" fill="rgba(56,189,248,0.1)" />
                <circle className="shape-element" cx="350" cy="280" r="30" fill="rgba(147,197,253,0.16)" />
              </svg>
              <svg className="bg-shape bg-shape-2" viewBox="0 0 400 400" fill="none">
                <path
                  className="shape-element"
                  d="M0 200 Q100 100, 200 200 T 400 200"
                  stroke="rgba(56,189,248,0.2)"
                  strokeWidth="60"
                  fill="none"
                />
                <path
                  className="shape-element"
                  d="M0 280 Q100 180, 200 280 T 400 280"
                  stroke="rgba(99,102,241,0.16)"
                  strokeWidth="40"
                  fill="none"
                />
              </svg>
              <svg className="bg-shape bg-shape-3" viewBox="0 0 400 400" fill="none">
                <circle className="shape-element" cx="60" cy="80" r="10" fill="rgba(56,189,248,0.28)" />
                <circle className="shape-element" cx="180" cy="120" r="12" fill="rgba(99,102,241,0.24)" />
                <circle className="shape-element" cx="300" cy="160" r="10" fill="rgba(147,197,253,0.28)" />
                <circle className="shape-element" cx="100" cy="260" r="10" fill="rgba(56,189,248,0.28)" />
                <circle className="shape-element" cx="240" cy="300" r="12" fill="rgba(99,102,241,0.24)" />
              </svg>
              <svg className="bg-shape bg-shape-4" viewBox="0 0 400 400" fill="none">
                <path
                  className="shape-element"
                  d="M100 100 Q150 50, 200 100 Q250 150, 200 200 Q150 250, 100 200 Q50 150, 100 100"
                  fill="rgba(56,189,248,0.14)"
                />
                <path
                  className="shape-element"
                  d="M250 200 Q300 150, 350 200 Q400 250, 350 300 Q300 350, 250 300 Q200 250, 250 200"
                  fill="rgba(99,102,241,0.12)"
                />
              </svg>
              <svg className="bg-shape bg-shape-5" viewBox="0 0 400 400" fill="none">
                <line className="shape-element" x1="0" y1="100" x2="300" y2="400" stroke="rgba(56,189,248,0.16)" strokeWidth="30" />
                <line className="shape-element" x1="100" y1="0" x2="400" y2="300" stroke="rgba(99,102,241,0.14)" strokeWidth="25" />
              </svg>
            </div>
          </div>

          <div className="menu-content-wrapper">
            <div>
              <div className="relative flex items-start justify-center border-b border-white/25 pb-4">
                <div data-menu-fade className="w-full">
                  {headerSlot ?? (
                    <span className="font-display text-sm font-bold tracking-wide text-white/90">
                      Amrita Sai Guided Labs
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeMenu}
                  aria-label="Close navigation menu"
                  className="absolute right-0 top-0 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ul className="menu-list">
                {items.map((item, idx) => {
                  const shape = item.shapeIndex ?? (((idx % 5) + 1) as 1 | 2 | 3 | 4 | 5);
                  const hasChildren = Boolean(item.children?.length);
                  const active = !hasChildren
                    ? pathname === item.href ||
                      (item.href !== '/paths' && pathname.startsWith(`${item.href}/`))
                    : false;
                  return (
                    <li key={`${item.href}-${item.label}`} className="menu-list-item" data-shape={shape}>
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        data-active={active ? 'true' : 'false'}
                        className={`nav-link ${
                          active ? 'template-sidebar-active-glass font-semibold text-[#0d2558]' : ''
                        }`}
                      >
                        <span className="relative z-10 shrink-0">
                          {item.icon ?? <ShieldCheck className="h-4 w-4" />}
                        </span>
                        <p className="nav-link-text flex-1 truncate">{item.label}</p>
                        {item.badge && (
                          <span className="relative z-10 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                            {item.badge}
                          </span>
                        )}
                        <div className="nav-link-hover-bg" />
                      </Link>
                      {hasChildren && item.children && (
                        <ul className="ml-4 mt-1 space-y-1 border-l border-white/25 pl-3">
                          {item.children.map((sub) => {
                            const subActive =
                              sub.href === '/practice/dsa'
                                ? pathname === '/practice' ||
                                  pathname === '/practice/dsa' ||
                                  (pathname.startsWith('/practice/') &&
                                    !pathname.startsWith('/practice/exercises'))
                                : pathname === sub.href || pathname.startsWith(`${sub.href}/`);
                            return (
                              <li key={sub.href}>
                                <Link
                                  href={sub.href}
                                  onClick={closeMenu}
                                  data-active={subActive ? 'true' : 'false'}
                                  className={`nav-link py-1.5 text-[13px] ${
                                    subActive
                                      ? 'template-sidebar-active-glass font-semibold text-[#0d2558]'
                                      : ''
                                  }`}
                                >
                                  <span className="relative z-10 shrink-0">{sub.icon}</span>
                                  <p className="nav-link-text flex-1 truncate">{sub.label}</p>
                                  <div className="nav-link-hover-bg" />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {footerSlot && (
              <div data-menu-fade className="mt-4 space-y-3">
                {footerSlot}
              </div>
            )}
          </div>
        </nav>
      </div>
    </div>
  );

  return (
    <div className={`kinetic-nav-root ${buttonClassName}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-expanded={isMenuOpen}
        aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className="nav-close-btn cursor-pointer"
      >
        <div className="menu-button-text">
          <p className="p-large">{buttonLabel}</p>
          <p className="p-large">{closeLabel}</p>
        </div>
        <div className="icon-wrap">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="100%"
            viewBox="0 0 16 16"
            fill="none"
            className="menu-button-icon"
          >
            <path
              d="M7.33333 16L7.33333 -3.2055e-07L8.66667 -3.78832e-07L8.66667 16L7.33333 16Z"
              fill="currentColor"
            />
            <path
              d="M16 8.66667L-2.62269e-07 8.66667L-3.78832e-07 7.33333L16 7.33333L16 8.66667Z"
              fill="currentColor"
            />
            <path
              d="M6 7.33333L7.33333 7.33333L7.33333 6C7.33333 6.73637 6.73638 7.33333 6 7.33333Z"
              fill="currentColor"
            />
            <path
              d="M10 7.33333L8.66667 7.33333L8.66667 6C8.66667 6.73638 9.26362 7.33333 10 7.33333Z"
              fill="currentColor"
            />
            <path
              d="M6 8.66667L7.33333 8.66667L7.33333 10C7.33333 9.26362 6.73638 8.66667 6 8.66667Z"
              fill="currentColor"
            />
            <path
              d="M10 8.66667L8.66667 8.66667L8.66667 10C8.66667 9.26362 9.26362 8.66667 10 8.66667Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </button>

      {mounted ? createPortal(overlayContent, document.body) : null}
    </div>
  );
}

export function useKineticSidebar(
  sidebarRef: React.RefObject<HTMLElement | null>,
  triggerKey: string
) {
  useEffect(() => {
    if (!sidebarRef.current) return;
    try {
      if (!gsap.parseEase('main')) {
        CustomEase.create('main', '0.65, 0.01, 0.05, 0.99');
      }
    } catch {}

    const cleanups: Array<() => void> = [];
    const ctx = gsap.context(() => {
      const root = sidebarRef.current;
      if (!root) return;
      const items = root.querySelectorAll('.sidebar-nav-item');

      gsap.fromTo(
        items,
        { x: -16, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.045,
          ease: gsap.parseEase('main') ? 'main' : 'power2.out',
          clearProps: 'transform,opacity',
        }
      );

      items.forEach((el) => {
        const icon = el.querySelector('.sidebar-nav-icon');
        const onEnter = () => {
          gsap.to(el, { x: 6, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
          if (icon) {
            gsap.to(icon, { scale: 1.12, duration: 0.3, ease: 'back.out(2)', overwrite: 'auto' });
          }
        };
        const onLeave = () => {
          gsap.to(el, { x: 0, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
          if (icon) {
            gsap.to(icon, { scale: 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
          }
        };
        el.addEventListener('mouseenter', onEnter);
        el.addEventListener('mouseleave', onLeave);
        cleanups.push(() => {
          el.removeEventListener('mouseenter', onEnter);
          el.removeEventListener('mouseleave', onLeave);
        });
      });
    }, sidebarRef);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, [sidebarRef]);

  useEffect(() => {
    if (!sidebarRef.current) return;
    const ctx = gsap.context(() => {
      const activeEl = sidebarRef.current?.querySelector('.sidebar-nav-active');
      if (activeEl) {
        gsap.fromTo(
          activeEl,
          { scale: 0.96, x: -4 },
          { scale: 1, x: 0, duration: 0.38, ease: 'back.out(1.6)', clearProps: 'transform' }
        );
      }
    }, sidebarRef);
    return () => ctx.revert();
  }, [sidebarRef, triggerKey]);
}

export function Component() {
  return <SterlingGateKineticNavigation />;
}
