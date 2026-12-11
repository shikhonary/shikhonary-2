import { Suspense } from "react";

import { EditShuddhoAshuddhoView } from "../components";

interface EditShuddhoAshuddhoPageProps {
  id: string;
}

export function EditShuddhoAshuddhoPage({ id }: EditShuddhoAshuddhoPageProps) {
  return (
    <Suspense>
      <EditShuddhoAshuddhoView id={id} />
    </Suspense>
  );
}
