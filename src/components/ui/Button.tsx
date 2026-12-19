import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-strong",
  secondary: "bg-surface text-ink border border-line hover:bg-surface-2",
  ghost: "bg-transparent text-brand hover:bg-brand-soft",
  danger: "bg-[#b42318] text-white hover:bg-[#912018]",
};

/** Minimum 44px high so the control is easy to hit on a phone. */
export function buttonClasses(variant: ButtonVariant = "primary", size: "md" | "sm" = "md"): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors",
    "disabled:opacity-60 disabled:cursor-not-allowed",
    size === "md" ? "min-h-11 px-4 py-2.5 text-base" : "min-h-9 px-3 py-1.5 text-sm",
    VARIANTS[variant],
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ComponentProps<"button"> & { variant?: ButtonVariant; size?: "md" | "sm" }) {
  return <button type={type} className={cn(buttonClasses(variant, size), className)} {...props} />;
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: "md" | "sm";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={cn(buttonClasses(variant, size), className)}>
      {children}
    </Link>
  );
}

export const inputClasses =
  "w-full min-h-11 rounded-md border border-line bg-surface px-3 py-2 text-ink placeholder:text-ink-2/70";
