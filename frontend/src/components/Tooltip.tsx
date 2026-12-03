import { useState, useEffect } from "react";
import type { ReactNode } from "react";

type TooltipProps = {
    label: string;
    children: ReactNode;
    tabletOnly?: boolean;
};

export default function Tooltip({
    label,
    children,
    tabletOnly = false
}: TooltipProps) {

    const [isHovered, setIsHovered] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);

    const isVisible = (isHovered || isFocused) && !isDismissed;

    useEffect(() => {
        if (!isVisible)
            return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape")
                setIsDismissed(true);
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isVisible]);

    return (
        <div
            className="relative inline-flex"
            onMouseEnter={() => {
                setIsHovered(true);
                setIsDismissed(false);
            }}
            onMouseLeave={() => setIsHovered(false)}
            onFocus={() => {
                setIsFocused(true);
                setIsDismissed(false);
            }}
            onBlur={() => setIsFocused(false)}
        >
            {children}

            {isVisible && (
                <div
                    aria-hidden="true"
                    className={`absolute top-full left-1/2
                    -translate-x-1/2 pt-2 z-50
                    ${tabletOnly ? "lg:hidden" : ""}`}
                >
                    <div className="relative bg-surface
                                    border border-soft-text/30
                                    rounded-md px-3 py-1.5
                                    text-xs text-text
                                    whitespace-nowrap shadow-lg">

                        <span
                            className="absolute -top-1 left-1/2
                                       -translate-x-1/2
                                       size-2 rotate-45 bg-surface
                                       border-t border-l
                                       border-soft-text/30"
                        />

                        {label}

                    </div>
                </div>
            )}
        </div>
    );
}
