"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQ_ITEMS = [
  {
    id: "spreadsheets-privacy",
    question: "Do participant spreadsheets leave my browser?",
    answer:
      "No. CSV and Excel files (.csv, .xlsx, .xls up to 15 MB) are parsed client-side in your browser using PapaParse and SheetJS. Nothing is uploaded to a server.",
  },
  {
    id: "storage-location",
    question: "Where are saved projects and drafts stored?",
    answer:
      "Project metadata and preferences live in localStorage (certimi.projects.v1, certimi.settings.v1, certimi.ui_session.v1.*). Larger drafts, datasets, and embedded images are offloaded to IndexedDB (certimi_storage_v1).",
  },
  {
    id: "formats-dates",
    question: "Which spreadsheet formats and date formats are supported?",
    answer:
      "CerTimi accepts .csv, .xlsx, and .xls files (with multi-sheet selection). Date formatting handles Excel serial numbers, ISO dates, DD/MM/YYYY, and MM/DD/YYYY strings.",
  },
  {
    id: "selective-export",
    question: "Can I export only selected participants or cancel a large ZIP run?",
    answer:
      "Yes. You can export the current participant, checked rows (Selected Participants), or the entire dataset into PDF, 2× PNG, or a .zip archive with live progress and mid-run cancellation.",
  },
  {
    id: "offline-account",
    question: "Do I need an account, API key, or internet connection after loading?",
    answer:
      "No account or API key is required. All layout editing, placeholder mapping, ID generation, and PDF/PNG/ZIP rendering run locally in the browser.",
  },
];

export default function LandingFaq() {
  return (
    <Accordion className="rounded-xl border border-[#262626] bg-[#111111] divide-y divide-[#262626]">
      {FAQ_ITEMS.map((item) => (
        <AccordionItem
          key={item.id}
          value={item.id}
          className="border-b-0 px-5"
        >
          <AccordionTrigger className="py-4 text-sm font-medium text-[#FAFAFA] hover:no-underline hover:text-[#FAFAFA]">
            {item.question}
          </AccordionTrigger>
          <AccordionContent className="pb-4 text-xs sm:text-[13px] text-[#A3A3A3] leading-relaxed">
            {item.answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
