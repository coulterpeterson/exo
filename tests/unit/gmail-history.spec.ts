/**
 * How Gmail History API records become incremental-sync changes
 * (src/main/services/gmail-history.ts). Records are shaped the way
 * users.history.list returns them for a labelId=INBOX query.
 */
import { test, expect } from "@playwright/test";
import { collectHistoryChanges, type HistoryChanges } from "../../src/main/services/gmail-history";

function collect(history: Parameters<typeof collectHistoryChanges>[0]): HistoryChanges {
  const changes: HistoryChanges = {
    newMessageIds: [],
    deletedMessageIds: [],
    readMessageIds: [],
    unreadMessageIds: [],
  };
  collectHistoryChanges(history, "INBOX", changes);
  return changes;
}

test.describe("collectHistoryChanges", () => {
  test("a message moved out of Spam into the inbox is fetched as new", () => {
    // Gmail reports "Not spam" as a label change on an existing message, never
    // as messagesAdded. Before this was handled, such a message never synced.
    const changes = collect([
      {
        id: "1001",
        labelsAdded: [{ message: { id: "spam-rescued" }, labelIds: ["INBOX"] }],
        labelsRemoved: [{ message: { id: "spam-rescued" }, labelIds: ["SPAM"] }],
      },
    ]);
    expect(changes.newMessageIds).toEqual(["spam-rescued"]);
    expect(changes.deletedMessageIds).toEqual([]);
  });

  test("arrivals count only with the queried label; archiving removes", () => {
    const changes = collect([
      {
        id: "1002",
        messagesAdded: [
          { message: { id: "arrived", labelIds: ["INBOX", "UNREAD"] } },
          { message: { id: "filtered-away", labelIds: ["CATEGORY_PROMOTIONS"] } },
        ],
      },
      { id: "1003", labelsRemoved: [{ message: { id: "archived" }, labelIds: ["INBOX"] }] },
    ]);
    expect(changes.newMessageIds).toEqual(["arrived"]);
    expect(changes.deletedMessageIds).toEqual(["archived"]);
  });

  test("UNREAD removed means read, UNREAD added means unread", () => {
    const changes = collect([
      { id: "1004", labelsRemoved: [{ message: { id: "now-read" }, labelIds: ["UNREAD"] }] },
      { id: "1005", labelsAdded: [{ message: { id: "now-unread" }, labelIds: ["UNREAD"] }] },
    ]);
    expect(changes.readMessageIds).toEqual(["now-read"]);
    expect(changes.unreadMessageIds).toEqual(["now-unread"]);
  });

  test("a message moved in and back out lands in both lists for sync to settle", () => {
    // incrementalSync fetches it and goes by the labels it has now.
    const changes = collect([
      { id: "1006", labelsAdded: [{ message: { id: "flip" }, labelIds: ["INBOX"] }] },
      { id: "1007", labelsRemoved: [{ message: { id: "flip" }, labelIds: ["INBOX"] }] },
    ]);
    expect(changes.newMessageIds).toEqual(["flip"]);
    expect(changes.deletedMessageIds).toEqual(["flip"]);
  });
});
