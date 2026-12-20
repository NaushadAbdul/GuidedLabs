import React from 'react';
import Image from 'next/image';

/**
 * Shared sunlit sky-blue clouds & smoothly masked campus building backdrop
 * used behind the frosted glassmorphic Website and Admin Console shells.
 */
export function SkyGlassBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20"
        style={{
          background:
            'linear-gradient(180deg, #64B3EE 0%, #98D4FA 36%, #CBE7FC 62%, #EBF5FD 100%)',
        }}
      />

      {/* Soft Drifting Cloud Canopy */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-20 overflow-hidden">
        <div
          className="absolute -left-24 -top-12 h-80 w-[44rem] rounded-full opacity-75 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0) 70%)',
          }}
        />
        <div
          className="absolute right-[-6%] top-[-4%] h-96 w-[46rem] rounded-full opacity-85 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 72%)',
          }}
        />
        <div
          className="absolute left-[26%] top-[10%] h-72 w-[40rem] rounded-full opacity-70 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)',
          }}
        />
      </div>

      {/* Smoothly Masked Lower Campus Building Horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[52vh] overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 32%, black 65%, black 100%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.65) 32%, black 65%, black 100%)',
        }}
      >
        <Image
          src="/images/campus-building.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.03] select-none object-cover object-center opacity-55 blur-[2px]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(203,231,252,0.5) 0%, rgba(232,243,253,0.4) 60%, rgba(239,247,255,0.8) 100%)',
          }}
        />
      </div>
    </>
  );
}
