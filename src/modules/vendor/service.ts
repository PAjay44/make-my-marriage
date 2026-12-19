import { randomUUID } from "node:crypto";
import { z } from "zod";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import {
  assignedEvents,
  listEvents,
  taskEvent,
} from "@/modules/events/service";
import { operators } from "@/modules/task/repository";
import { prepareVendors, vendors } from "./repository";
import {
  bookingSchema,
  serviceStatuses,
  vendorSchema,
  type Booking,
} from "./schema";

export class VendorError extends Error {}
export async function workspaceVendorSummaries(weddingId: string) {
  return (
    await vendors()
      .find({ weddingId, archived: false })
      .sort({ name: 1 })
      .toArray()
  ).map((vendor) => ({
    id: vendor._id,
    name: vendor.name,
    category: vendor.category,
    bookings: vendor.bookings.map((booking) => ({
      description: booking.description,
      events: booking.events.map(({ eventId, status }) => ({
        eventId,
        status,
      })),
      amount: booking.amount,
      paid: paidAmount(booking),
      due: booking.due,
    })),
  }));
}
const denied = () =>
  new VendorError("You do not have permission for this vendor action.");
const stale = () =>
  new VendorError("This record changed. Refresh and try again.");
export function paidAmount(booking: Booking) {
  const payments = new Map<string, number>();
  let refunds = 0;
  for (const entry of booking.ledger) {
    if (entry.kind === "Payment") payments.set(entry.id, entry.amount);
    if (entry.kind === "Correction") payments.set(entry.target, entry.amount);
    if (entry.kind === "Refund") refunds += entry.amount;
  }
  return [...payments.values()].reduce((a, b) => a + b, 0) - refunds;
}
function money(value: FormDataEntryValue | null) {
  const s = String(value ?? "").trim();
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s))
    throw new VendorError(
      "Enter a valid amount with up to two decimal places.",
    );
  const [whole, fraction = ""] = s.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(amount) || amount <= 0)
    throw new VendorError("Enter an amount greater than zero.");
  return amount;
}
export async function vendorAccess(userId: string, weddingId: string) {
  if (await canOpenAdminWorkspace(userId, weddingId)) {
    const events = await listEvents(userId, weddingId);
    return {
      admin: true,
      events: events.map((e) => ({
        id: e.id,
        name: e.name,
        service: true,
        payment: true,
      })),
    };
  }
  const memberships = await operators().find({ userId }).toArray();
  const ids = new Map(memberships.map((m) => [m.eventId, m.permissions]));
  // Resolve only events for this wedding through the scoped vendor assignments.
  const managed = await assignedEvents(userId);
  const candidates = new Set([...ids.keys(), ...managed.map((e) => e._id)]);
  const events = [];
  for (const id of candidates) {
    const event = await taskEvent(id);
    if (!event || event.weddingId !== weddingId) continue;
    const rights = ids.get(id);
    if (
      event.managerId === userId ||
      rights?.includes("vendors") ||
      rights?.includes("payments")
    ) {
      events.push({
        id,
        name: event.name,
        service: event.managerId === userId || !!rights?.includes("vendors"),
        payment: !!rights?.includes("payments"),
      });
    }
  }
  if (!events.length) throw denied();
  return { admin: false, events };
}
export async function vendorBoard(
  userId: string,
  weddingId: string,
  eventId?: string,
) {
  const access = await vendorAccess(userId, weddingId);
  if (eventId) {
    if (!access.events.some((e) => e.id === eventId)) throw denied();
    access.events = access.events.filter((e) => e.id === eventId);
    access.admin = false;
  }
  await prepareVendors();
  const rows = await vendors()
    .find(access.admin ? { weddingId } : { weddingId, archived: false })
    .sort({ name: 1 })
    .toArray();
  const views = rows.flatMap((v) => {
    const bookings = v.bookings.flatMap((b) => {
      const events = b.events.filter((e) =>
        access.events.some((a) => a.id === e.eventId),
      );
      if (!events.length && !access.admin) return [];
      const financial =
        access.admin ||
        events.some((e) =>
          access.events.some((a) => a.id === e.eventId && a.payment),
        );
      // A shared package is visible for payment only when all covered events are authorized.
      const showMoney =
        financial &&
        (access.admin ||
          b.events.every((e) =>
            access.events.some((a) => a.id === e.eventId && a.payment),
          ));
      return [
        {
          ...b,
          events,
          amount: showMoney ? b.amount : null,
          paid: showMoney ? paidAmount(b) : null,
          ledger: showMoney ? b.ledger : [],
        },
      ];
    });
    return access.admin || bookings.length ? [{ ...v, bookings }] : [];
  });
  return { access, vendors: views };
}
export async function changeVendor(
  userId: string,
  weddingId: string,
  data: FormData,
) {
  const access = await vendorAccess(userId, weddingId);
  await prepareVendors();
  const op = String(data.get("operation"));
  const id = String(data.get("id") || randomUUID());
  z.uuid().parse(id);
  if (op === "restore") {
    if (!access.admin) throw denied();
    if (
      !(
        await vendors().updateOne(
          { _id: id, weddingId, archived: true },
          { $set: { archived: false }, $inc: { version: 1 } },
        )
      ).matchedCount
    )
      throw stale();
    return;
  }
  const current = await vendors().findOne({
    _id: id,
    weddingId,
    archived: false,
  });
  if (op === "create" || op === "edit") {
    if (!access.admin) throw denied();
    const details = vendorSchema.parse(
      Object.fromEntries(
        ["name", "category", "phone", "email", "location", "notes"].map((k) => [
          k,
          String(data.get(k) ?? ""),
        ]),
      ),
    );
    if (op === "create") {
      const duplicate = await vendors().findOne({
        weddingId,
        archived: false,
        name: {
          $regex:
            "^" + details.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$",
          $options: "i",
        },
        location: details.location,
      });
      if (duplicate && data.get("confirmDuplicate") !== "1")
        throw new VendorError(
          "A vendor with this name and location exists. Confirm duplicate to continue.",
        );
      await vendors().insertOne({
        _id: id,
        weddingId,
        ...details,
        archived: false,
        version: 0,
        bookings: [],
      });
      return;
    }
    if (!current) throw stale();
    const result = await vendors().updateOne(
      { _id: id, weddingId, archived: false, version: current.version },
      { $set: details, $inc: { version: 1 } },
    );
    if (!result.matchedCount) throw stale();
    return;
  }
  if (!current) throw denied();
  if (op === "archive") {
    if (!access.admin) throw denied();
    if (
      !(
        await vendors().updateOne(
          { _id: id, weddingId, version: current.version },
          { $set: { archived: true }, $inc: { version: 1 } },
        )
      ).matchedCount
    )
      throw stale();
    return;
  }
  const version = Number(data.get("version"));
  if (version !== current.version) throw stale();
  const bookings = structuredClone(current.bookings);
  if (op === "booking") {
    if (!access.admin) throw denied();
    const details = bookingSchema.parse({
      events: [...new Set(data.getAll("event").map(String))],
      amount: money(data.get("amount")),
      due: String(data.get("due") ?? ""),
      description: String(data.get("description") ?? ""),
    });
    if (details.events.some((id) => !access.events.some((e) => e.id === id)))
      throw denied();
    bookings.push({
      id: randomUUID(),
      amount: details.amount,
      due: details.due,
      description: details.description,
      ledger: [],
      events: details.events.map((eventId) => ({
        eventId,
        arrival: "",
        instructions: "",
        status: "Scheduled",
      })),
    });
  } else {
    const booking = bookings.find((b) => b.id === data.get("booking"));
    if (!booking) throw denied();
    if (op === "service") {
      const eventId = String(data.get("event"));
      const service = booking.events.find((e) => e.eventId === eventId);
      if (!service || !access.events.some((e) => e.id === eventId && e.service))
        throw denied();
      const details = z
        .object({
          arrival: z.union([z.literal(""), z.iso.time({ precision: -1 })]),
          instructions: z.string().trim().max(2000),
          status: z.enum(serviceStatuses),
        })
        .parse({
          arrival: data.get("arrival"),
          instructions: data.get("instructions"),
          status: data.get("status"),
        });
      Object.assign(service, details);
    } else if (["Payment", "Correction", "Refund"].includes(op)) {
      if (
        !access.admin &&
        !booking.events.every((e) =>
          access.events.some((a) => a.id === e.eventId && a.payment),
        )
      )
        throw denied();
      const amount = money(data.get("amount"));
      const date = z.iso.date().parse(data.get("date"));
      const reason = z
        .string()
        .trim()
        .max(2000)
        .parse(data.get("reason") ?? "");
      const method = z
        .enum(["UPI", "Bank Transfer", "Cash", "Cheque", "Other"])
        .parse(data.get("method"));
      const reference = z
        .string()
        .trim()
        .max(200)
        .parse(data.get("reference") ?? "");
      const target = String(data.get("target") ?? "");
      if (op !== "Payment" && !reason)
        throw new VendorError("A reason is required.");
      if (
        op === "Correction" &&
        !booking.ledger.some((e) => e.id === target && e.kind === "Payment")
      )
        throw denied();
      booking.ledger.push({
        id: randomUUID(),
        kind: op as "Payment" | "Correction" | "Refund",
        amount,
        date,
        method,
        reference,
        reason,
        target,
        actor: userId,
        createdAt: new Date().toISOString(),
      });
      const paid = paidAmount(booking);
      if (paid < 0 || paid > booking.amount)
        throw new VendorError(
          "The resulting paid balance is outside the booking amount.",
        );
    } else throw denied();
  }
  if (
    !(
      await vendors().updateOne(
        { _id: id, weddingId, archived: false, version },
        { $set: { bookings }, $inc: { version: 1 } },
      )
    ).matchedCount
  )
    throw stale();
}
