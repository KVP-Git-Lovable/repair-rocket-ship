// The service completion report: gathered from the ticket's records each time, never stored.
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toJpeg } from "@/lib/images";

export type PartRow = { name: string; quantity: number };

/**
 * Parts on the report: everything used from engineers' bags, plus part charges typed in by hand.
 * A charge made from bag usage is already counted by the usage itself.
 */
export function reportPartRows(
  usage: { part_name: string; quantity_used: number }[],
  lines: { line_type: string; description: string; quantity: number; bag_usage_id: string | null }[],
): PartRow[] {
  const rows = new Map<string, PartRow>();
  const add = (name: string, quantity: number) => {
    const key = name.trim().toLowerCase();
    const row = rows.get(key);
    if (row) row.quantity += quantity;
    else rows.set(key, { name: name.trim(), quantity });
  };
  usage.forEach((u) => add(u.part_name, u.quantity_used));
  lines.filter((l) => l.line_type === "part" && !l.bag_usage_id).forEach((l) => add(l.description, Number(l.quantity)));
  return [...rows.values()];
}

export async function fetchTicketParts(ticketId: string, ticketNumber: string): Promise<PartRow[]> {
  const [usage, lines] = await Promise.all([
    supabase.from("bag_usage_log").select("part_name, quantity_used").or(`ticket_id.eq.${ticketId},ticket_number.eq.${ticketNumber}`),
    supabase.from("ticket_line_items").select("line_type, description, quantity, bag_usage_id").eq("ticket_id", ticketId),
  ]);
  if (usage.error) throw usage.error;
  if (lines.error) throw lines.error;
  return reportPartRows(usage.data, lines.data);
}

export async function fetchReportData(ticketId: string) {
  const [ticket, closures, checklists, visits, photos] = await Promise.all([
    supabase.from("tickets").select("*").eq("id", ticketId).single(),
    supabase.from("case_closures").select("*").eq("ticket_id", ticketId).order("closed_at", { ascending: false }).limit(1),
    supabase.from("ticket_checklists").select("*, ticket_checklist_items(*)").eq("ticket_id", ticketId).order("created_at"),
    supabase.from("checkin_log").select("dispatcher_name, check_in_time, check_out_time").eq("ticket_id", ticketId).order("check_in_time"),
    supabase.from("service_photos").select("stage, file_url").eq("ticket_id", ticketId).order("created_at"),
  ]);
  const failed = [ticket, closures, checklists, visits, photos].find((r) => r.error);
  if (failed?.error) throw failed.error;
  const closure = closures.data![0];
  if (!closure) throw new Error("Close the case first to get its report.");
  return {
    ticket: ticket.data!,
    closure,
    checklists: checklists.data!.map((c) => ({
      ...c,
      ticket_checklist_items: [...c.ticket_checklist_items].sort((a, b) => a.item_order - b.item_order),
    })),
    visits: visits.data!,
    photos: photos.data!,
    parts: await fetchTicketParts(ticketId, ticket.data!.ticket_number),
  };
}

export type ReportData = Awaited<ReturnType<typeof fetchReportData>>;

const RESULT: Record<string, string> = { pass: "Pass", fail: "Fail", na: "N/A" };
const MARGIN = 40;
const BLUE: [number, number, number] = [30, 64, 175];
const when = (iso: string) => format(new Date(iso), "d MMM yyyy, h:mm a");

async function loadPhoto(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Photo unavailable");
  return toJpeg(await response.blob(), 1000);
}

/** Lays the report out on A4. Returns the file and how many photos could not be loaded. */
export async function buildServiceReport(data: ReportData) {
  const { ticket, closure, checklists, visits, photos, parts } = data;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const inner = width - MARGIN * 2;
  let y = MARGIN;
  let missingPhotos = 0;

  const room = (needed: number) => {
    if (y + needed > height - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };
  const heading = (text: string, keepWith = 60) => {
    room(keepWith);
    y += 10;
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...BLUE);
    doc.text(text, MARGIN, y + 10);
    doc.setDrawColor(...BLUE).setLineWidth(0.8).line(MARGIN, y + 16, width - MARGIN, y + 16);
    y += 28;
  };
  const paragraph = (label: string, text: string) => {
    room(34);
    doc.setFont("helvetica", "bold").setFontSize(9).setTextColor(90);
    doc.text(label, MARGIN, y + 8);
    y += 20;
    doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(20);
    for (const line of doc.splitTextToSize(text, inner)) {
      room(14);
      doc.text(line, MARGIN, y);
      y += 14;
    }
    y += 2;
  };
  const table = (head: string[] | null, body: string[][], columnStyles: Record<number, object> = {}) => {
    autoTable(doc, {
      startY: y,
      head: head ? [head] : undefined,
      body,
      theme: head ? "grid" : "plain",
      margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: MARGIN },
      styles: { fontSize: 9, cellPadding: 4, textColor: 20 },
      headStyles: { fillColor: BLUE, textColor: 255 },
      columnStyles,
      rowPageBreak: "avoid",
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  };

  doc.setFont("helvetica", "bold").setFontSize(18).setTextColor(20);
  doc.text("Service Completion Report", MARGIN, y + 16);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(90);
  doc.text("FieldServ Pro", width - MARGIN, y + 8, { align: "right" });
  doc.text(ticket.ticket_number, width - MARGIN, y + 22, { align: "right" });
  y += 36;

  table(
    null,
    [
      ["Customer", ticket.customer_name],
      ["Site", ticket.location_address || "-"],
      ["Equipment", ticket.asset_name || "-"],
      ["Reported issue", ticket.issue],
      ["Engineer", [...new Set(visits.map((v) => v.dispatcher_name))].join(", ") || ticket.engineer_name || "-"],
      ["Closed", when(closure.closed_at)],
      ["Outcome", closure.closure_type],
    ],
    { 0: { cellWidth: 100, fontStyle: "bold", textColor: 90 } },
  );

  heading("Work done");
  if (closure.closed_remotely) paragraph("How", "Resolved remotely by video call");
  paragraph("Resolution", closure.resolution_summary || "No summary recorded.");
  if (closure.root_cause) paragraph("Root cause", closure.root_cause);
  if (Number(closure.labor_hours) > 0) paragraph("Labour", `${closure.labor_hours} h`);
  if (closure.follow_up_required) {
    const date = closure.follow_up_date ? format(new Date(`${closure.follow_up_date}T00:00:00`), "d MMM yyyy") : "date to be agreed";
    paragraph("Follow-up", [date, closure.follow_up_notes].filter(Boolean).join(": "));
  }

  if (visits.length) {
    heading("Site visits");
    table(["Engineer", "Arrived", "Left"], visits.map((v) => [v.dispatcher_name, when(v.check_in_time), v.check_out_time ? when(v.check_out_time) : "-"]));
  }

  heading("Checklist results");
  if (!checklists.length) paragraph("", "No checklist on this ticket.");
  for (const checklist of checklists) {
    paragraph(checklist.template_name, "");
    y -= 12;
    table(
      ["Item", "Result", "Notes"],
      checklist.ticket_checklist_items.map((i) => [i.title, RESULT[i.result ?? ""] ?? "Not checked", i.notes || ""]),
      { 1: { cellWidth: 70 }, 2: { cellWidth: 180 } },
    );
  }

  heading("Parts used");
  if (parts.length) table(["Part", "Quantity"], parts.map((p) => [p.name, String(p.quantity)]), { 1: { cellWidth: 80 } });
  if (closure.parts_used) paragraph("Also noted", closure.parts_used);
  if (!parts.length && !closure.parts_used) paragraph("", "No parts used.");

  const photoGrid = async (title: string, items: { url: string; caption?: string }[]) => {
    if (!items.length) return;
    const cellWidth = (inner - 12) / 2;
    const cellHeight = 170;
    heading(title, cellHeight + 50);
    let column = 0;
    for (const item of items) {
      let image;
      try {
        image = await loadPhoto(item.url);
      } catch {
        missingPhotos += 1;
        continue;
      }
      if (column === 0) room(cellHeight + 16);
      const scale = Math.min(cellWidth / image.width, cellHeight / image.height);
      const x = MARGIN + column * (cellWidth + 12);
      doc.addImage(image.dataUrl, "JPEG", x, y, image.width * scale, image.height * scale);
      if (item.caption) {
        doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(90);
        doc.text(doc.splitTextToSize(item.caption, cellWidth)[0], x, y + cellHeight + 10);
      }
      column = (column + 1) % 2;
      if (column === 0) y += cellHeight + 20;
    }
    if (column === 1) y += cellHeight + 20;
  };

  await photoGrid("Before photos", photos.filter((p) => p.stage === "before").map((p) => ({ url: p.file_url })));
  await photoGrid("After photos", photos.filter((p) => p.stage === "after").map((p) => ({ url: p.file_url })));
  await photoGrid(
    "Checklist photos",
    checklists.flatMap((c) => c.ticket_checklist_items.flatMap((i) => (i.photo_urls ?? []).map((url) => ({ url, caption: i.title })))),
  );

  heading("Customer sign-off", 130);
  if (closure.signature_data) {
    doc.addImage(closure.signature_data, "PNG", MARGIN, y, 210, 70);
    y += 76;
    doc.setDrawColor(150).setLineWidth(0.5).line(MARGIN, y, MARGIN + 210, y);
    doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(20);
    doc.text(closure.signed_by_name || "", MARGIN, y + 14);
    if (closure.signed_at) doc.setFontSize(8).setTextColor(90).text(`Signed ${when(closure.signed_at)}`, MARGIN, y + 27);
  } else {
    paragraph("", closure.closed_remotely ? "Resolved remotely: no on-site signature." : "Not signed by the customer.");
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(130);
    doc.text(`${ticket.ticket_number} · Page ${page} of ${pages}`, width - MARGIN, height - 18, { align: "right" });
  }

  return { blob: doc.output("blob"), missingPhotos };
}
