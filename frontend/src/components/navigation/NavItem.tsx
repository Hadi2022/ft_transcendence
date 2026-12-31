import { NavLink } from "react-router";
import type { LucideIcon } from "lucide-react";
import Tooltip from "../Tooltip";

type NavItemProps = {
    to: string;
    label: string;
    icon: LucideIcon;
    isPlaceholder?: boolean;
};

export default function NavItem({
    to,
    label,
    icon: Icon, //React requires this to be capitalized
    isPlaceholder = false
}: NavItemProps) {

    return (
        <Tooltip label={label} tabletOnly>
            <NavLink
                to={to}
                aria-label={label}
                aria-current={isPlaceholder ? false : "page"}
                className={({ isActive }) =>
                    `navlink whitespace-nowrap
                    inline-flex items-center justify-center
                    min-h-11 min-w-11 lg:min-w-0
                    border-b-2
                    ${isActive && !isPlaceholder
                        ? "border-primary text-primary"
                        : "border-transparent"}`
                }
            >
                <Icon
                    className="size-6 lg:hidden"
                    aria-hidden="true"
                />

                <span className="hidden lg:inline">
                    {label}
                </span>
            </NavLink>
        </Tooltip>
    );
}
