import type { ReactNode } from 'react'

/** How a create form renders inside the setup checklist instead of its own modal. */
export interface StepMode {
  title: string
  /** Called with the new record's id once the form has saved. */
  onSaved: (id?: string) => void
  /** The step's buttons; `submit` runs the form's own validation and save. */
  actions: (a: { submit: () => void; pending: boolean; disabled?: boolean }) => ReactNode
  /** Figma wraps the recipient fields in a bordered card. */
  boxed?: boolean
}

/** Section title, fields and a divided action row: the body of one setup-checklist step (Figma 6113:36482). */
export function StepFrame({ title, footer, boxed, children }: { title: string; footer: ReactNode; boxed?: boolean; children: ReactNode }) {
  return (
    <>
      <div className="flex flex-col gap-5 px-6 pb-6">
        <h3 className="font-['DM_Sans'] text-lg leading-7 font-medium text-[#101828]">{title}</h3>
        {boxed ? <div className="rounded-[14px] border border-[#eaeaea] p-4">{children}</div> : children}
      </div>
      <div className="border-t border-[#e4e7ec]">
        <div className="flex flex-col-reverse gap-3 p-6 sm:flex-row [&>*]:flex-1">{footer}</div>
      </div>
    </>
  )
}
