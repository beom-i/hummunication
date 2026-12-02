import { Skeleton } from "@/components/ui/skeleton";

export function BulletinDetailSkeleton() {
  return <main className="weekly-main min-w-0 flex-1 bg-card px-6 pt-6 pb-[120px] max-sm:px-4 max-sm:pt-16" aria-busy="true" role="status" aria-label="주보 상세 불러오는 중">
    <div className="mx-auto w-full max-w-[640px]" aria-hidden="true">
      <Skeleton className="size-10 rounded-full max-sm:hidden" />
      <Skeleton className="mt-6 h-9 w-56" />
      <Skeleton className="mt-2 h-4 w-48" />
      <Skeleton className="mt-[26px] h-[212px] w-full rounded-[18px]" />
      <Skeleton className="mt-10 h-6 w-16" />
      <div className="mt-4 grid grid-cols-2 gap-3">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="aspect-[4/5] rounded-[18px]" />)}</div>
    </div>
  </main>;
}
