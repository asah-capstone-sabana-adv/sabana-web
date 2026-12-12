import React from 'react';

export const PhoneMockup: React.FC = () => {
  return (
    <div className="flex w-full select-none justify-center">
      <img
        src="/assets/login-phone-mockup.png"
        alt="Pratinjau aplikasi Sabana Adventure di layar ponsel"
        width={792}
        height={993}
        decoding="async"
        className="block h-auto w-auto max-h-[min(520px,58vh)] max-w-full drop-shadow-[0_26px_46px_rgba(0,0,0,0.55)]"
      />
    </div>
  );
};
