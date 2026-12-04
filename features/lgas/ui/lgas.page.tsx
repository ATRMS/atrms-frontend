"use client"
import { CodeNameMasterDataPage } from "@/components/shared/code-name-master-data-page"
import { PreloadButton } from "@/components/shared/preload-button"
import { apiPaths } from "@/lib/api/endpoints"
import { queryKeys } from "@/lib/query-keys"

export function LgasPage() {
  return (
    <CodeNameMasterDataPage
      resource="lgas"
      title="LGAs"
      description="Manage local government areas used in master data."
      singular="LGA"
      collectionPath={apiPaths.masterData.lgas}
      detailPath={apiPaths.masterData.lgaDetail}
      activatePath={apiPaths.masterData.lgaActivate}
      deactivatePath={apiPaths.masterData.lgaDeactivate}
      codeTakenKey="master-data.lga.code-taken"
      headerActions={
        <PreloadButton
          path={apiPaths.masterData.lgasPreload}
          label="Load the state's LGAs"
          invalidate={queryKeys.masterData.resourceRoot("lgas")}
          done={(added) =>
            added === 0
              ? "Every LGA of the state is already listed."
              : `${added} ${added === 1 ? "LGA" : "LGAs"} added. Rename any that your state writes differently.`
          }
        />
      }
    />
  )
}
