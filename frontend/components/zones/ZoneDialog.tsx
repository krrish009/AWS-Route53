"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import FormField from "@cloudscape-design/components/form-field";
import Input from "@cloudscape-design/components/input";
import Modal from "@cloudscape-design/components/modal";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Textarea from "@cloudscape-design/components/textarea";
import { deleteZone, updateZone, type Zone } from "../../lib/zones";

export default function ZoneDialog({ zone, action, onClose, onSaved, onDeleted }: {
  zone: Zone; action: "edit" | "delete"; onClose: () => void;
  onSaved: (zone: Zone) => void; onDeleted: () => void;
}) {
  const [description, setDescription] = useState(zone.description);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const deleting = action === "delete";
  const allowed = deleting ? confirmation === "delete" : description.length <= 256;
  async function submit() {
    if (!allowed || busy) return;
    setBusy(true); setError("");
    try {
      if (deleting) { await deleteZone(zone.id); onDeleted(); }
      else { onSaved(await updateZone(zone.id, description)); }
    } catch (err) { setError(err instanceof Error ? err.message : "Request failed"); }
    finally { setBusy(false); }
  }
  return <Modal visible onDismiss={() => { if (!busy) onClose(); }}
    header={deleting ? "Delete hosted zone" : "Edit hosted zone"}
    footer={<Box float="right"><SpaceBetween direction="horizontal" size="xs">
      <Button onClick={onClose} disabled={busy}>Cancel</Button>
      <Button variant="primary" onClick={() => void submit()} disabled={!allowed} loading={busy}>{deleting ? "Delete hosted zone" : "Save changes"}</Button>
    </SpaceBetween></Box>}>
    <SpaceBetween size="m">
      {error && <Alert type="error">{error}</Alert>}
      {deleting ? <>
        <Alert type="warning">Deleting a hosted zone is permanent. Remove non-default DNS records before deleting the zone.</Alert>
        <Box>Hosted zone: <strong>{zone.domain_name}</strong></Box>
        <FormField label="To confirm, type delete"><Input name="delete-confirmation" value={confirmation} onChange={({detail}) => setConfirmation(detail.value)} disabled={busy}/></FormField>
      </> : <>
        <Box>Domain name: <strong>{zone.domain_name}</strong></Box>
        <FormField label="Description — optional" constraintText="Maximum 256 characters." errorText={description.length > 256 ? "Description is too long" : undefined}>
          <Textarea name="edit-zone-description" value={description} disabled={busy} onChange={({detail}) => setDescription(detail.value)}/>
        </FormField>
      </>}
    </SpaceBetween>
  </Modal>;
}
