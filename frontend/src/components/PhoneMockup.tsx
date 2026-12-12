import React from 'react';

export const PhoneMockup: React.FC = () => {
  return (
    <div className="relative w-full max-w-[460px] select-none">
      <div className="relative overflow-hidden rounded-[28px] border border-border/60 bg-[#D6D7D4] shadow-[0_28px_70px_rgba(15,22,18,0.18)]">
        <img
          src="/assets/login-phone-mockup.jpg"
          alt="Pratinjau aplikasi Sabana Adventure di layar ponsel"
          width={1500}
          height={1125}
          decoding="async"
          className="block h-auto w-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[28px] ring-1 ring-inset ring-black/5"
        />
      </div>
    </div>
  );
};
