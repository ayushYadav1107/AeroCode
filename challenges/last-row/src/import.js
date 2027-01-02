import { readLines } from "./lines.js";

/** Reads "name;email" rows. The first row holds the column names. */
export async function importContacts(pieces) {
  const contacts = [];
  const skipped = [];
  let row = 0;

  for await (const line of readLines(pieces)) {
    row += 1;
    if (row === 1 || line.trim() === "") continue;

    const [name, email] = line.split(";").map((part) => part.trim());
    if (email?.includes("@")) contacts.push({ name, email });
    else skipped.push(row);
  }

  return { contacts, skipped };
}
