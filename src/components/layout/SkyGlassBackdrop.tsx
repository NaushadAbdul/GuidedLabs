import React from 'react';
import Image from 'next/image';

/**
 * Shared deep-navy, cobalt, sky-cyan, and lavender-white wave backdrop
 * matching the official landing page color palette across the student and admin portals.
 */
export function SkyGlassBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20"
        style={{
          background:
            'linear-gradient(135deg, #EBF1FE 0%, #F4F7FE 42%, #EAF3FF 72%, #DCE8FD 100%)',
        }}
      />

      {/* Soft Navy-to-Sky Abstract Glow Blobs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
        <div
          className="absolute -left-24 -top-24 h-80 w-[34rem] rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #0D2558 0%, #1D4ED8 45%, rgba(255,255,255,0) 75%)',
          }}
        />
        <div
          className="absolute -right-24 top-[-8%] h-96 w-[40rem] rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #38BDF8 0%, #93C5FD 48%, rgba(255,255,255,0) 75%)',
          }}
        />
        <div
          className="absolute -bottom-24 right-[-6%] h-96 w-[44rem] rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #0D2558 0%, #1D4ED8 45%, rgba(56,189,248,0) 76%)',
          }}
        />
        <div
          className="absolute bottom-[8%] left-[-6%] h-72 w-[36rem] rounded-full opacity-25 blur-3xl"
          style={{
            background: 'radial-gradient(circle, #67E8F9 0%, #BFDBFE 50%, rgba(255,255,255,0) 76%)',
          }}
        />
      </div>

      {/* Subtle Masked Lower Campus Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[44vh] overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 40%, black 75%, black 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 40%, black 75%, black 100%)',
        }}
      >
        <Image
          src="/images/campus-building.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.03] select-none object-cover object-center opacity-25 blur-[2px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(241,245,253,0.72) 0%, rgba(232,240,254,0.58) 65%, rgba(220,232,253,0.88) 100%)',
          }}
        />
      </div>
    </>
  );
}
