import { expect, type APIRequestContext } from "@playwright/test";
const mailpit = "http://127.0.0.1:8025";
type Mail = { ID: string; Subject: string; To: { Address: string }[] };

async function messages(
  api: APIRequestContext,
  email: string,
): Promise<Mail[]> {
  const response = await api.get(mailpit + "/api/v1/search", {
    params: { query: "to:" + email, limit: 100 },
    timeout: 4000,
  });
  expect(response.ok(), "Mailpit search is available").toBeTruthy();
  const body = (await response.json()) as { messages: Mail[] | null };
  return (body.messages ?? []).filter((message) =>
    message.To.some((to) => to.Address === email),
  );
}

export async function emailLink(
  api: APIRequestContext,
  email: string,
  subject: string,
  baseURL: string,
  path: string,
  exclude?: string,
) {
  let link = "";
  await expect
    .poll(
      async () => {
        const matches = (await messages(api, email)).filter(
          (message) => message.Subject === subject,
        );
        for (const match of matches) {
          const response = await api.get(
            mailpit + "/api/v1/message/" + match.ID,
          );
          expect(response.ok()).toBeTruthy();
          const { Text } = (await response.json()) as { Text: string };
          const urls = Text.match(/https?:\/\/[^\s<>]+/g) ?? [];
          for (const value of urls) {
            const url = new URL(value);
            if (
              url.origin === baseURL &&
              url.pathname.startsWith(path) &&
              url.href !== exclude
            ) {
              link = url.href;
              return true;
            }
          }
        }
        return false;
      },
      {
        timeout: 12000,
        message: "Expected email subject for the test recipient: " + subject,
      },
    )
    .toBe(true);
  return link;
}

export async function cleanMail(api: APIRequestContext, recipients: string[]) {
  const ids = new Set<string>();
  for (const email of recipients) {
    for (const message of await messages(api, email)) ids.add(message.ID);
  }
  if (ids.size) {
    const response = await api.delete(mailpit + "/api/v1/messages", {
      data: { IDs: [...ids] },
    });
    expect(
      response.ok(),
      "Only messages for this test run are deleted",
    ).toBeTruthy();
  }
}
