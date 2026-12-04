import type { gmail_v1 } from "googleapis";

/** What incremental sync acts on, gathered from Gmail's History API. */
export interface HistoryChanges {
  newMessageIds: string[];
  deletedMessageIds: string[];
  readMessageIds: string[];
  unreadMessageIds: string[];
}

/**
 * Sort one page of History API records, fetched with `labelId` as the filter,
 * into the changes incremental sync acts on. Appends to `changes`; the same
 * message can land in several lists, and the caller decides between them.
 */
export function collectHistoryChanges(
  history: gmail_v1.Schema$History[],
  labelId: string,
  changes: HistoryChanges,
): void {
  for (const item of history) {
    if (item.messagesAdded) {
      for (const msg of item.messagesAdded) {
        if (msg.message?.id && msg.message?.labelIds?.includes(labelId)) {
          changes.newMessageIds.push(msg.message.id);
        }
      }
    }

    if (item.messagesDeleted) {
      for (const msg of item.messagesDeleted) {
        if (msg.message?.id) {
          changes.deletedMessageIds.push(msg.message.id);
        }
      }
    }

    if (item.labelsRemoved) {
      for (const labelChange of item.labelsRemoved) {
        if (!labelChange.message?.id) continue;
        // Archived (INBOX label removed)
        if (labelChange.labelIds?.includes("INBOX")) {
          changes.deletedMessageIds.push(labelChange.message.id);
        }
        // Marked as read (UNREAD label removed)
        if (labelChange.labelIds?.includes("UNREAD")) {
          changes.readMessageIds.push(labelChange.message.id);
        }
      }
    }

    if (item.labelsAdded) {
      for (const labelChange of item.labelsAdded) {
        if (!labelChange.message?.id) continue;
        if (labelChange.labelIds?.includes("UNREAD")) {
          changes.unreadMessageIds.push(labelChange.message.id);
        }
        // Detect draft-to-sent conversions: when a user sends our synced
        // Gmail draft, the History API reports it as labelsAdded (SENT)
        // rather than messagesAdded. Treat it as a new message so
        // incrementalSync can run draft cleanup on the thread.
        if (labelChange.labelIds?.includes("SENT")) {
          changes.newMessageIds.push(labelChange.message.id);
        }
        // An existing message moved into the inbox: out of Spam, back
        // from Trash, or un-archived in another client. Gmail reports a
        // label change, not a new message, so without this it is never
        // fetched.
        if (labelChange.labelIds?.includes("INBOX")) {
          changes.newMessageIds.push(labelChange.message.id);
        }
      }
    }
  }
}
