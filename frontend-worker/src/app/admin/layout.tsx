"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { Users, Shield, MessageSquare, BarChart3, FileText, Zap, Gamepad2, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin/overview", icon: BarChart3, label: "Overview" },
  { href: "/admin/workers", icon: Users, label: "Workers" },
  { href: "/admin/policies", icon: FileText, label: "Policies" },
  { href: "/admin/claims", icon: Shield, label: "Claims" },
  { href: "/admin/triggers", icon: Zap, label: "Triggers" },
  { href: "/admin/simulate", icon: Gamepad2, label: "Simulate" },
  { href: "/admin/chat", icon: MessageSquare, label: "Chat" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window !== "undefined" && pathname !== "/admin") {
      if (!sessionStorage.getItem("kavach_admin")) {
        router.replace("/admin");
      }
    }
  }, [router, pathname]);

  // Don't show sidebar on login page
  if (pathname === "/admin") {
    return <>{children}</>;
  }

  const handleLogout = () => {
    sessionStorage.removeItem("kavach_admin");
    router.push("/admin");
  };

  return (
    <div className="flex flex-col h-full max-w-full">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-slate-950/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="flex items-center space-x-2">
          <div className="bg-amber-500/20 p-1.5 rounded-lg">
            <Shield className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <span className="font-bold text-sm">KAVACH</span>
            <span className="text-xs text-amber-400 ml-2 bg-amber-500/10 px-1.5 py-0.5 rounded">ADMIN</span>
          </div>
        </div>
        <button onClick={handleLogout} className="text-slate-400 hover:text-white transition-colors" title="Logout">
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto scrollbar-hide pb-24">
        {children}
      </main>

      {/* Bottom Nav — scrollable for 7 items */}
      <div className="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto px-2 py-3 pb-6 z-50 bg-slate-950/95 backdrop-blur-md border-t border-white/5">
        <nav className="flex items-center justify-between overflow-x-auto scrollbar-hide gap-0.5">
          {NAV.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="relative flex flex-col items-center min-w-[48px] py-1.5 px-1">
                {isActive && (
                  <div className="absolute inset-0 bg-amber-500/10 rounded-xl" />
                )}
                <Icon className={cn("w-5 h-5 mb-0.5 transition-colors relative z-10", isActive ? "text-amber-400" : "text-slate-500")} />
                <span className={cn("text-[9px] font-medium relative z-10", isActive ? "text-amber-400" : "text-slate-600")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
