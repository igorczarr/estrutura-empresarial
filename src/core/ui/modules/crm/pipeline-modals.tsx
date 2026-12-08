"use client";

import type { FormEvent } from "react";
import { Button } from "@/core/ui/primitives/button";
import { Input } from "@/core/ui/primitives/input";
import { Modal } from "@/core/ui/primitives/modal";
import type { CrmOpportunityDto } from "./crm-types";

interface PipelineModalsProps {
  valueModalOpp: CrmOpportunityDto | null;
  valueInput: string;
  onValueInputChange: (val: string) => void;
  onCloseValueModal: () => void;
  onSubmitValue: (event: FormEvent) => void;
  lossModalOpp: CrmOpportunityDto | null;
  lossReasonInput: string;
  onLossReasonChange: (val: string) => void;
  onCloseLossModal: () => void;
  onSubmitLoss: (event: FormEvent) => void;
  busy: boolean;
}

export function PipelineModals({
  valueModalOpp,
  valueInput,
  onValueInputChange,
  onCloseValueModal,
  onSubmitValue,
  lossModalOpp,
  lossReasonInput,
  onLossReasonChange,
  onCloseLossModal,
  onSubmitLoss,
  busy,
}: PipelineModalsProps) {
  return (
    <>
      <Modal
        open={Boolean(valueModalOpp)}
        onClose={onCloseValueModal}
        title="Atualizar valor estimado"
        description={valueModalOpp?.title}
      >
        <form onSubmit={onSubmitValue} className="space-y-4">
          <Input
            placeholder="Ex: 3500,00"
            value={valueInput}
            onChange={(e) => onValueInputChange(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCloseValueModal}>
              Cancelar
            </Button>
            <Button type="submit" disabled={busy}>
              Salvar valor
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(lossModalOpp)}
        onClose={onCloseLossModal}
        title="Registrar perda da oportunidade"
        description={lossModalOpp?.title}
      >
        <form onSubmit={onSubmitLoss} className="space-y-4">
          <Input
            placeholder="Motivo da perda (opcional)"
            value={lossReasonInput}
            onChange={(e) => onLossReasonChange(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCloseLossModal}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              Confirmar perda
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
