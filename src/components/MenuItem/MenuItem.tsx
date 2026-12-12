import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

interface IMenuItemProps {
    label: string;
    icon?: React.ReactNode;
    arrow?: boolean;
    to: string;
}

export default function MenuItem({ label, icon, arrow = true, to }: IMenuItemProps) {
    return (
        <Link
            to={to}
            className="bg-surface flex flex-row items-center w-full p-4 justify-between text-text-primary hover:bg-surface-muted/70 transition-colors"
        >
            <div className="items-center flex flex-row gap-3">
                {icon && (
                    <span className="w-4 h-4 text-text-muted items-center justify-center flex shrink-0">
                        {icon}
                    </span>
                )}
                <span className="text-sm font-medium text-text-primary">{label}</span>
            </div>
            <div className="text-text-muted">
                {arrow && <ChevronRight size={18} />}
            </div>
        </Link>
    );
}