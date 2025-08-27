'use client'
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline'

export default function Topbar({ open, setOpen }:{open:boolean, setOpen:(v:boolean)=>void}) {
  return (
    <header className="sticky top-0 z-30 bg-white/70 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <button
          className="md:hidden p-2 rounded-lg hover:bg-slate-100"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <XMarkIcon className="h-6 w-6"/> : <Bars3Icon className="h-6 w-6" />}
        </button>
        <div className="font-semibold text-slate-800">CRM Aqua</div>
        <div />
      </div>
    </header>
  )
}
