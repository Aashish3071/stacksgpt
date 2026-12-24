import { StudioHeader } from "@/components/studio/StudioHeader";
import { PageSkeleton } from "@/components/studio/StudioLoading";

export default function Loading() {
  return (
    <>
      <StudioHeader />
      <div className="st-wrap">
        <PageSkeleton />
      </div>
    </>
  );
}
