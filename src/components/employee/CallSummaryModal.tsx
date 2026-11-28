import type { CallHistoryEntry } from '../../features/branchCalling/types'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

export function CallSummaryModal({
  entry,
  onClose,
}: {
  entry: CallHistoryEntry | null
  onClose: () => void
}) {
  return (
    <Modal
      open={Boolean(entry)}
      title="Call summary"
      onClose={onClose}
      footer={
        <Button className="text-[15px]" onClick={onClose}>
          Close
        </Button>
      }
    >
      {entry ? (
        <div className="space-y-2 text-[15px] text-slate-700">
          <p>
            <span className="font-semibold text-slate-900">Customer:</span> {entry.summary.customerName}
          </p>
          <p>
            <span className="font-semibold text-slate-900">Outcome:</span> {entry.summary.callOutcome}
          </p>
          <p>
            <span className="font-semibold text-slate-900">Pending EMI:</span> {entry.summary.pendingEmi}
          </p>
          <p>
            <span className="font-semibold text-slate-900">Commitment:</span> {entry.summary.promisedAmount} by{' '}
            {entry.summary.promisedDate}
          </p>
          <p>
            <span className="font-semibold text-slate-900">Follow-up:</span> {entry.summary.followUpDate}
          </p>
          <p className="rounded-xl bg-violet-50 px-3 py-2 text-[14px] text-violet-900">
            {entry.summary.recommendedAction}
          </p>
          <p className="text-[13px] text-slate-500">{entry.summary.conversationSummary}</p>
          <p className="text-[12px] text-violet-700">AI-generated simulated summary</p>
        </div>
      ) : null}
    </Modal>
  )
}