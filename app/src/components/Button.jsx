import React from "react";

export const classNames = (...names) => names.filter(Boolean).join(" ");

export function Button({
  children,
  kind = "outline",
  className = "",
  ...props
}) {
  return (
    <button
      type="button"
      className={classNames("btn", kind, className)}
      {...props}
    >
      {children}
    </button>
  );
}
