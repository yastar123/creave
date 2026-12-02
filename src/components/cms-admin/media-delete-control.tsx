import { useState } from "react";
import { Trash2 } from "lucide-react";

import {
  CmsMediaDeleteError,
  type CmsMediaAsset,
  useDeleteCmsMedia,
} from "@/lib/cms-client";

export function CmsMediaDeleteControl({
  asset,
  onDeleted,
}: {
  asset: CmsMediaAsset;
  onDeleted: (asset: CmsMediaAsset) => void;
}) {
  const deletion = useDeleteCmsMedia();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [usedConfirmRequired, setUsedConfirmRequired] = useState(false);
  const [usages, setUsages] = useState<string[]>([]);
  const [error, setError] = useState("");

  async function deleteFile(confirmUsed = false) {
    setError("");
    try {
      await deletion.mutateAsync({ name: asset.name, confirmUsed });
      setDialogOpen(false);
      onDeleted(asset);
    } catch (deleteError) {
      if (deleteError instanceof CmsMediaDeleteError && deleteError.status === 409) {
        setError(deleteError.message);
        setUsages(deleteError.usages);
        setUsedConfirmRequired(true);
        return;
      }
      setError(deleteError instanceof Error ? deleteError.message : "The file could not be deleted.");
    }
  }

  function openDialog() {
    setUsedConfirmRequired(false);
    setUsages([]);
    setError("");
    setDialogOpen(true);
  }

  return (
    <div className="ca-media-delete-control">
      <button
        aria-label={`Delete ${asset.name}`}
        className="ca-button ca-button-light ca-media-delete-button"
        onClick={openDialog}
        type="button"
      >
        <Trash2 size={13} /> Delete
      </button>
      {dialogOpen && (
        <div
          aria-labelledby={`delete-title-${asset.name}`}
          className="ca-media-delete-dialog"
          role="alertdialog"
        >
          <strong id={`delete-title-${asset.name}`}>Delete {asset.name}?</strong>
          {usedConfirmRequired ? (
            <>
              <p>This file is still used in these places. Deleting it may leave broken media:</p>
              <ul>{usages.map((usage) => <li key={usage}>{usage}</li>)}</ul>
            </>
          ) : (
            <p>This permanently removes the file from public/uploads/.</p>
          )}
          {error && <p className="ca-media-error" role="alert">{error}</p>}
          <div className="ca-media-delete-actions">
            <button
              className="ca-button ca-button-light"
              disabled={deletion.isPending}
              onClick={() => setDialogOpen(false)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="ca-button ca-button-dark"
              disabled={deletion.isPending}
              onClick={() => void deleteFile(usedConfirmRequired)}
              type="button"
            >
              {deletion.isPending ? "Deleting…" : usedConfirmRequired ? "Delete anyway" : "Delete file"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
