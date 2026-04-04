import { BottomNav } from "@/components/ui/bottom-nav";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="flex-1 overflow-y-auto pb-28 scrollbar-hide relative z-10 w-full h-full">
        {children}
      </div>
      <BottomNav />
    </>
  );
}
