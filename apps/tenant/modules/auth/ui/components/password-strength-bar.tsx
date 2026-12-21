"use client";

import React from "react";

interface PasswordStrengthBarProps {
  password: string;
}

export const PasswordStrengthBar: React.FC<PasswordStrengthBarProps> = ({
  password,
}) => {
  if (!password) return null;

  const strength =
    password.length < 8
      ? 1
      : /[A-Z]/.test(password) && /[0-9]/.test(password) && password.length >= 10
      ? 3
      : 2;

  const label =
    strength === 1 ? "দুর্বল" : strength === 2 ? "মাঝারি" : "শক্তিশালী";

  const activeColor =
    strength === 1
      ? "bg-amber-500"
      : strength === 2
      ? "bg-sky-500"
      : "bg-primary";

  const labelColor =
    strength === 1
      ? "text-amber-600 dark:text-amber-400"
      : strength === 2
      ? "text-sky-600 dark:text-sky-400"
      : "text-primary";

  return (
    <div className="flex items-center gap-2 pt-1">
      <div className="flex flex-1 items-center gap-1.5">
        {[1, 2, 3].map((level) => (
          <div
            key={level}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
              strength >= level ? activeColor : "bg-muted"
            }`}
          />
        ))}
      </div>
      <span
        className={`text-xs font-semibold font-solaiman tracking-normal shrink-0 ${labelColor}`}
      >
        {label}
      </span>
    </div>
  );
};
